import { useState } from 'react'
import type { Resume } from '../model'
import { AREAS, fixAll, type Area, type Review } from '../review'
import { Spelling } from './Spelling'
import { Reword } from './Reword'
import { level } from './Editor'
import type { Update } from './store'

const WORD = { good: 'Ready to send', mid: 'Nearly there', low: 'Needs work' }

export function Check({ resume, update, result, pages, show, toast }: { resume: Resume; update: Update; result: Review; pages: number; show: (at: string, entry?: string) => void; toast: (s: string) => void }) {
  const [seen, setSeen] = useState<string | null>(null)
  const { issues, score, areas } = result
  const fixable = issues.filter((i) => i.fix && i.id !== 'photo').length
  const read = async () => {
    setSeen('Reading…')
    try {
      const [{ renderPdf }, { readPdf }] = await Promise.all([import('../pdf/render'), import('../import/pdf')])
      const { lines } = await readPdf(await (await renderPdf(resume)).arrayBuffer())
      setSeen(lines.map((l) => (l.bullet ? '• ' : '') + l.text.replace(/\t/g, '   ')).join('\n'))
    } catch (e) {
      console.error(e)
      setSeen('The PDF could not be read back.')
    }
  }
  const fix = () => {
    const { resume: x, count } = fixAll(resume, pages)
    update(() => x)
    toast(`Fixed ${count} thing${count === 1 ? '' : 's'}. Use undo at the top to go back.`)
  }
  return (
    <div className="checks">
      <div className="result" data-level={level(score)}>
        <p className="big"><b>{score}</b><span>out of 100</span></p>
        <div>
          <h2>{WORD[level(score)]}</h2>
          <p>{issues.length ? `${issues.length} thing${issues.length > 1 ? 's' : ''} to improve.${fixable ? ` ${fixable} can be fixed for you.` : ''}` : 'Nothing left to fix. Match it to a job next.'}</p>
          {fixable ? <button className="btn primary" onClick={fix}>Fix everything possible</button> : null}
        </div>
      </div>
      <dl className="areas">
        {(Object.keys(AREAS) as Area[]).map((a) => (
          <div key={a} data-level={level(areas[a])}>
            <dt>{AREAS[a].label}<small>{AREAS[a].about}</small></dt>
            <dd><span className="meter"><i style={{ width: areas[a] + '%' }} /></span>{areas[a]}</dd>
          </div>
        ))}
      </dl>
      <Spelling resume={resume} update={update} />
      <ul className="issues">
        {issues.map((i) => (
          <li key={i.id}>
            <h3>{i.title}</h3>
            <p>{i.detail}</p>
            {i.quote ? <blockquote><mark>{i.quote}</mark></blockquote> : null}
            {i.after ? <blockquote className="after">{i.after}</blockquote> : null}
            <div className="row">
              {i.fix ? <button className="btn primary sm" onClick={() => update(i.fix!)}>{i.fixLabel}</button> : null}
              <button className="btn sm" onClick={() => show(i.at, i.entry)}>{i.fix ? 'Edit it myself' : 'Go there'}</button>
            </div>
          </li>
        ))}
      </ul>
      <Reword resume={resume} update={update} />
      <div className="seen">
        <h3>What hiring software sees</h3>
        <p>This reads the text back out of your finished PDF. If it’s all here and in order, an application system should manage too.</p>
        <button className="btn" onClick={read}>{seen ? 'Read it again' : 'Read my PDF'}</button>
        {seen ? <pre tabIndex={0}>{seen}</pre> : null}
      </div>
      <p className="soft">There’s no official resume score, and every employer’s software is different. This one checks the things recruiters and application systems commonly trip over.</p>
    </div>
  )
}
