import { useEffect, useRef, useState } from 'react'
import { blankResume, newEntry, newGroup, newSection, type Resume } from '../model'
import { JOBS } from '../review/ideas'
import { draftSummary } from '../review'
import { splitTags } from '../import/parse'
import { Icon } from './Icon'

const STEPS = ['The job you want', 'How to reach you', 'What you’ve done', 'Education', 'Skills']

/** Five short questions instead of an empty page. */
export function Guide({ onDone, onCancel }: { onDone: (r: Resume) => void; onCancel: () => void }) {
  const [step, setStep] = useState(0)
  const [kind, setKind] = useState(JOBS[0].id)
  const [a, setA] = useState({ goal: '', name: '', email: '', phone: '', location: '', title: '', org: '', start: '', end: '', school: '', degree: '', when: '', skills: '' })
  const [now, setNow] = useState(false)
  const [lines, setLines] = useState<string[]>([])
  const [skills, setSkills] = useState<string[]>([])
  const head = useRef<HTMLHeadingElement>(null)
  useEffect(() => { head.current?.focus() }, [step])
  const job = JOBS.find((x) => x.id === kind)!
  const none = kind === 'none'
  const field = (k: keyof typeof a, label: string, more: object = {}) => (
    <label className="field"><span>{label}</span><input {...more} value={a[k]} onChange={(e) => setA({ ...a, [k]: e.target.value })} /></label>
  )
  const flip = (list: string[], set: (x: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

  const finish = () => {
    const r = blankResume(a.name.trim() ? `${a.name.trim()} resume` : 'My resume')
    Object.assign(r.basics, { name: a.name.trim(), title: a.goal.trim(), email: a.email.trim(), phone: a.phone.trim(), location: a.location.trim() })
    const done = newEntry({ title: a.title.trim(), org: a.org.trim(), start: a.start.trim(), end: now ? 'Present' : a.end.trim(), bullets: lines.length ? lines : [''] })
    const edu = newSection('education', { entries: [newEntry({ title: a.degree.trim(), org: a.school.trim(), end: a.when.trim() })] })
    const work = newSection(none ? 'volunteering' : 'experience', { entries: [done], ...(none ? { title: 'Activities' } : {}) })
    const tags = [...new Set([...skills, ...splitTags(a.skills)])]
    // With no work history, education goes first.
    r.sections = [newSection('summary'), ...(none ? [edu, work] : [work, edu]), newSection('skills', { groups: [newGroup('', tags)] })]
    const s = draftSummary(r)
    if (s) r.sections[0].text = s
    onDone(r)
  }

  return (
    <main className="guide">
      <p className="soft">Step {step + 1} of {STEPS.length}</p>
      <h1 ref={head} tabIndex={-1}>{STEPS[step]}</h1>
      <form onSubmit={(e) => { e.preventDefault(); if (step < STEPS.length - 1) setStep(step + 1); else finish() }}>
        {step === 0 ? (
          <>
            {field('goal', 'Job title', { placeholder: 'For example: Shop Assistant' })}
            <fieldset>
              <legend>Which is closest to your experience?</legend>
              <div className="row">
                {JOBS.map((x) => (
                  <label key={x.id} className={'chip' + (kind === x.id ? ' on' : '')}>
                    <input type="radio" name="kind" className="sr" checked={kind === x.id} onChange={() => { setKind(x.id); setLines([]); setSkills([]) }} /><span>{x.name}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </>
        ) : step === 1 ? (
          <div className="grid">
            {field('name', 'Full name', { autoComplete: 'name' })}
            {field('email', 'Email', { type: 'email', autoComplete: 'email' })}
            {field('phone', 'Phone', { type: 'tel', autoComplete: 'tel' })}
            {field('location', 'City and country')}
          </div>
        ) : step === 2 ? (
          <>
            <p>{none ? 'A project, club, volunteering or helping in a family business all count.' : 'Start with your latest job. You can add more later.'}</p>
            <div className="grid">
              {field('title', none ? 'Your role' : 'Job title', none ? { placeholder: 'For example: Event Volunteer' } : {})}
              {field('org', none ? 'Where' : 'Company')}
              {field('start', 'Start', { placeholder: 'Mar 2021' })}
              {now ? null : field('end', 'End', { placeholder: 'Jun 2024' })}
              <label className="check"><input type="checkbox" checked={now} onChange={(e) => setNow(e.target.checked)} /><span>I do this now</span></label>
            </div>
            <fieldset>
              <legend>Tick only what’s true. You’ll fill in the [blanks] next.</legend>
              <ul className="picks">
                {job.lines.map((l) => <li key={l}><label className="check"><input type="checkbox" checked={lines.includes(l)} onChange={() => flip(lines, setLines, l)} /><span>{l}</span></label></li>)}
              </ul>
            </fieldset>
          </>
        ) : step === 3 ? (
          <div className="grid">
            {field('school', 'School')}
            {field('degree', 'Degree or course')}
            {field('when', 'End', { placeholder: 'Jun 2024' })}
          </div>
        ) : (
          <>
            <fieldset>
              <legend>Choose the ones you really have</legend>
              <div className="row">
                {job.skills.map((x) => (
                  <label key={x} className={'chip' + (skills.includes(x) ? ' on' : '')}>
                    <input type="checkbox" className="sr" checked={skills.includes(x)} onChange={() => flip(skills, setSkills, x)} />
                    {skills.includes(x) ? <Icon n="check" s={14} /> : null}<span>{x}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            {field('skills', 'Other skills, separated with commas')}
          </>
        )}
        <div className="row guide-nav">
          <button type="button" className="btn" onClick={() => (step ? setStep(step - 1) : onCancel())}>Back</button>
          <button className="btn primary">{step < STEPS.length - 1 ? 'Next' : 'Make my resume'}</button>
        </div>
      </form>
    </main>
  )
}
