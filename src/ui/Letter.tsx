import { useState } from 'react'
import type { Letter as L, Resume } from '../model'
import { draftLetter } from '../review/letter'
import type { Update } from './store'

export function Letter({ resume, update, ad }: { resume: Resume; update: Update; ad: string }) {
  const l = resume.letter
  const [state, setState] = useState('')
  const set = (p: Partial<L>, k?: string) => update((r) => ({ ...r, letter: { ...r.letter, ...p } }), k)
  const gaps = l.text.match(/\[[^\]]+\]/g) ?? []
  const save = async (f: 'pdf' | 'docx' | 'txt') => {
    setState('Making it…')
    try {
      const [m, { download }] = await Promise.all([import('../export/letter'), import('../export')])
      const blob = f === 'pdf' ? await m.letterPdf(resume) : f === 'docx' ? await m.letterDocx(resume) : new Blob([l.text.replace(/\n/g, '\r\n')], { type: 'text/plain;charset=utf-8' })
      download(blob, `${(resume.basics.name || 'My').replace(/[\\/:*?"<>|]/g, '')} Cover Letter.${f}`)
      setState('')
    } catch (e) { console.error(e); setState('That file could not be made. Please try again.') }
  }
  return (
    <section className="letter">
      <h2>Cover letter</h2>
      <p>Starts from your own results and the advert above, in the same style as your resume.</p>
      <div className="grid">
        <label className="field"><span>Job title</span><input value={l.role} onChange={(e) => set({ role: e.target.value }, 'l-role')} /></label>
        <label className="field"><span>Employer</span><input value={l.company} onChange={(e) => set({ company: e.target.value }, 'l-co')} /></label>
      </div>
      <button className="btn" onClick={() => set({ text: draftLetter(resume, ad) })}>{l.text.trim() ? 'Start the draft again' : 'Write a first draft'}</button>
      {l.text ? (
        <>
          <label className="field"><span>Your letter</span><textarea rows={14} value={l.text} onChange={(e) => set({ text: e.target.value }, 'l-text')} /></label>
          {gaps.length ? <p>Still to fill in: {gaps.map((g, i) => <span key={i}><mark>{g}</mark> </span>)}</p> : null}
          <div className="row">
            <button className="btn primary" onClick={() => save('pdf')}>Download letter as PDF</button>
            <button className="btn" onClick={() => save('docx')}>Word</button>
            <button className="btn" onClick={() => save('txt')}>Text</button>
          </div>
          {state ? <p role="status">{state}</p> : null}
        </>
      ) : null}
    </section>
  )
}
