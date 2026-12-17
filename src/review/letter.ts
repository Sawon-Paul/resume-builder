import { visible, type Resume } from '../model'
import { matchJob, showSkill } from './job'

const list = (a: string[]) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1))

/** A first draft built only from facts on the resume. Square brackets mark what only the person can write. */
export function draftLetter(r: Resume, ad = ''): string {
  const v = visible(r), { role, company } = r.letter
  const jobs = v.sections.filter((s) => s.type === 'experience').flatMap((s) => s.entries)
  const skills = v.sections.filter((s) => s.type === 'skills').flatMap((s) => s.groups.flatMap((g) => g.tags))
  const matched = ad.trim() ? (matchJob(r, ad)?.found ?? []).map(showSkill) : []
  const use = (matched.length >= 2 ? matched : skills).slice(0, 4)
  const proof = jobs.flatMap((j) => j.bullets.filter((b) => /\d/.test(b)).map((b) => ({ j, b }))).slice(0, 3)
  const now = jobs[0]
  const out = ['Dear Hiring Manager,']
  out.push(`I am applying for the ${role || '[job title]'} position at ${company || '[company]'}.${now?.title ? ` ${/^present$/i.test(now.end) ? 'I currently work' : 'Most recently I worked'} as ${/^[aeiou]/i.test(now.title) ? 'an' : 'a'} ${now.title}${now.org ? ` at ${now.org}` : ''}.` : ''}`)
  if (proof.length) out.push('Some results from my work:\n' + proof.map(({ b }) => '• ' + b.replace(/[.;]$/, '')).join('\n'))
  if (use.length) out.push(`The role calls for skills I use regularly, including ${list(use)}.`.replace('The role calls for skills I use regularly', matched.length >= 2 ? 'Your advert asks for skills I already have' : 'I would bring skills'))
  out.push(`I would like to join ${company || '[company]'} because [one specific reason: a product, a project or a value you share].`)
  out.push('Thank you for your time. I would welcome the chance to talk.')
  out.push(`Kind regards,\n${v.basics.name || '[your name]'}`)
  return out.join('\n\n')
}
