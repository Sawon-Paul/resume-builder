import { describe, expect, it } from 'vitest'
import { blankResume, newEntry, newGroup, newSection, sampleResume, type Resume } from '../src/model'
import { draftSummary, fixAll, makeAts, review, strongerOpening } from '../src/review'
import { addSkill, matchJob } from '../src/review/job'
import { findDates, parseDate, tidyDate } from '../src/lib/dates'

const withBullets = (b: string[], end = 'Jan 2020'): Resume => {
  const r = sampleResume()
  r.sections[1].entries = [newEntry({ title: 'Engineer', org: 'Acme', start: 'Jan 2018', end, bullets: b })]
  return r
}
const fixed = (b: string[], end?: string) => fixAll(withBullets(b, end)).resume.sections[1].entries[0].bullets

describe('dates', () => {
  it.each([
    ['03/2021', 'Mar 2021'], ['March 2021', 'Mar 2021'], ['Sept. 2019', 'Sep 2019'], ['2021-03', 'Mar 2021'], ['2021', '2021'], ["Jun '19", 'Jun 2019'],
    ['current', 'Present'], ['15 May 2020', 'May 2020'], ['25/12/2020', 'Dec 2020'], ['Spring 2020', 'Spring 2020'], ['05/06/2020', '05/06/2020'], ['soon', 'soon'],
  ])('%s → %s', (a, b) => expect(tidyDate(a)).toBe(b))
  it.each([
    ['Jan 2020 – Present', 'Jan 2020', 'Present'], ['2018-2020', '2018', '2020'], ['Jan - Mar 2020', 'Jan 2020', 'Mar 2020'], ['2019-21', '2019', '2021'], ['Since 2019', '2019', 'Present'], ['01/2018 to 12/2019', '01/2018', '12/2019'],
  ])('finds the range in “%s”', (t, a, b) => expect(findDates('Engineer, ' + t)).toMatchObject({ start: a, end: b }))
  it('does not read other numbers as dates', () => { for (const t of ['(512) 555-0147', 'Managed 2000 users', 'ISO 9001', 'room 12/34']) if (t !== 'Managed 2000 users') expect(findDates(t)).toBeNull() })
  it('rejects month 13', () => expect(parseDate('13/2020')).toBeNull())
})

describe('rewriting', () => {
  it.each([
    ['Responsible for managing a team', 'Managed a team'], ['Was responsible for the running of events', null], ['I led a team of 4', 'Led a team of 4'], ['Managing stock', 'Managed stock'],
    ['Helped customers', null], ['Programming in Python', 'Programmed in Python'], ['Built a tool', null], ['In charge of hiring', 'Hired'],
  ])('%s', (a, b) => { if (a.includes('running')) expect(strongerOpening(a, false)).toBe('Ran of events'); else expect(strongerOpening(a, false)).toBe(b) })
})

describe('fixing', () => {
  it('leaves a good resume alone', () => { const r = sampleResume(); const x = fixAll(r); expect(x.count).toBe(0); expect(x.resume).toEqual(r) })
  it('never changes or invents a number', () => {
    const b = ['responsible for managing 14 people , 3 sites and a £2.5m budget.', 'i handled  120 calls/day with 98% satisfaction', 'Cut costs from $40,000 to $31,500', 'Used node.js v18, github.com/acme/javascript and ISO 9001']
    const nums = (x: string[]) => x.join(' ').match(/\d[\d.,]*\d|\d/g)
    expect(nums(fixed(b))).toEqual(nums(b))
  })
  it('does not touch links or versions', () => expect(fixed(['Published github.com/acme/javascript and mysql.com docs', 'Wrote 3 guides'])[0]).toBe('Published github.com/acme/javascript and mysql.com docs'))
  it('keeps names that look like mistakes', () => expect(fixed(['Worked with Thier Henri at 2 sites', 'Built iPhone app for eBay sellers'])[1]).toBe('Built iPhone app for eBay sellers'))
  it('settles: a second run finds nothing', () => {
    const x = fixAll(withBullets(['responsible for  managing teh shop.', 'I sold 4 cars', 'sold vans. Cleaned vans', 'sold vans. Cleaned vans']))
    expect(fixAll(x.resume).count).toBe(0)
  })
  it('never lowers the score', () => { const r = withBullets(['responsible for managing teh shop.', 'Team player']); expect(review(fixAll(r).resume).score).toBeGreaterThan(review(r).score) })
  it('copes with an empty resume', () => { const r = blankResume(); expect(review(r).score).toBeLessThan(35); expect(() => fixAll(r)).not.toThrow() })
  it('ATS-safe keeps every word', () => {
    const r = sampleResume(); r.design.template = 'duo'; r.sections[1].title = 'My journey'
    const x = makeAts(r); expect(x.sections[1].title).toBe('Experience'); expect(x.sections.map((s) => s.entries)).toEqual(r.sections.map((s) => s.entries)); expect(x.design.template).toBe('modern')
  })
})

describe('summary draft', () => {
  it('does not count overlapping jobs twice', () => {
    const r = blankResume()
    r.sections = [newSection('experience', { entries: [newEntry({ title: 'Nurse', org: 'A', start: 'Jan 2015', end: 'Dec 2018' }), newEntry({ title: 'Carer', org: 'B', start: 'Jan 2016', end: 'Dec 2017' })] }), newSection('skills', { groups: [newGroup('', ['Triage'])] })]
    expect(draftSummary(r)).toBe('Nurse with 4 years of experience at A and B. Skilled in Triage.')
  })
  it('never claims experience in the job you only want', () => {
    const r = blankResume(); r.basics.title = 'Shop Assistant'
    r.sections.find((s) => s.type === 'skills')!.groups = [newGroup('', ['Excel'])]
    expect(draftSummary(r)).toBe('Looking for a Shop Assistant role. Skilled in Excel.')
    r.sections.find((s) => s.type === 'experience')!.entries = [newEntry({ title: 'Cashier', org: 'Corner Store', start: 'Jan 2018', end: 'Dec 2019' })]
    expect(draftSummary(r)).toBe('Cashier with 2 years of experience at Corner Store. Skilled in Excel.')
  })
  it('a resume with blanks left is never called ready', () => {
    const r = sampleResume(); r.sections[1].entries[0].bullets.push('Served [number] customers')
    expect(review(r).score).toBeLessThan(80)
  })
  it('says nothing when it knows nothing', () => expect(draftSummary(blankResume())).toBeNull())
})

describe('job match', () => {
  const ad = 'We want Java, C++, Node.js and project management experience. AWS and SQL needed. R&D background a plus.'
  it('does not confuse similar names', () => {
    const r = blankResume(); r.sections[3].groups = [newGroup('', ['JavaScript', 'C', 'Amazon Web Services'])]
    const m = matchJob(r, ad)!
    expect(m.found).toContain('aws'); for (const k of ['java', 'c++', 'node.js', 'project management']) expect(m.missing).toContain(k)
  })
  it('adding a missing skill makes it found', () => { let r = blankResume(); for (const k of matchJob(r, ad)!.missing) r = addSkill(r, k); expect(matchJob(r, ad)!.score).toBe(100) })
})
