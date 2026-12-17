import { useState } from 'react'
import type { Resume } from '../model'
import { aiRequest, applyChange, readAnswer, type Change } from '../review/ai'
import type { Update } from './store'

export function Reword({ resume, update }: { resume: Resume; update: Update }) {
  const [request, setRequest] = useState('')
  const [copied, setCopied] = useState(false)
  const [answer, setAnswer] = useState('')
  const [changes, setChanges] = useState<Change[] | null>(null)
  const start = async () => {
    let ad = ''
    try { ad = sessionStorage.getItem('job:' + resume.id) ?? '' } catch { /* no advert */ }
    const t = aiRequest(resume, ad)
    setRequest(t); setChanges(null); setAnswer('')
    try { await navigator.clipboard.writeText(t); setCopied(true) } catch { setCopied(false) }
  }
  const take = (c: Change) => { update((r) => applyChange(r, c)); setChanges((a) => a!.filter((x) => x !== c)) }
  const safe = changes?.filter((c) => !c.invented.length) ?? []
  return (
    <div className="reword">
      <h3>Reword it with a free AI chat</h3>
      <p>Works with any AI chat you already use. Your name, email, phone and links are left out, but your job history is included, so skip this if it’s confidential.</p>
      <button className="btn" onClick={start}>{copied && request ? 'Copied. Copy again' : 'Copy the request'}</button>
      {request ? (
        <>
          {copied ? null : <label className="field"><span>Copy this text</span><textarea readOnly rows={5} value={request} onFocus={(e) => e.target.select()} /></label>}
          <label className="field"><span>Paste it into the chat, then paste the answer here</span><textarea rows={5} value={answer} onChange={(e) => setAnswer(e.target.value)} /></label>
          <button className="btn primary" disabled={!answer.trim()} onClick={() => setChanges(readAnswer(resume, answer))}>Show the changes</button>
        </>
      ) : null}
      {changes && !changes.length ? <p role="status">{safe.length ? '' : 'No changes left to review. If you just pasted an answer, check that its lines start with numbers like [1].'}</p> : null}
      {changes?.length ? (
        <>
          {safe.length > 1 ? <button className="btn" onClick={() => { update((r) => safe.reduce(applyChange, r)); setChanges(changes.filter((c) => !safe.includes(c))) }}>Accept all {safe.length} that add no new numbers</button> : null}
          <ul className="issues">
            {changes.map((c) => (
              <li key={c.key}>
                <blockquote><mark>{c.before}</mark></blockquote>
                <blockquote className="after">{c.after}</blockquote>
                {c.invented.length ? <p className="error">The AI added {c.invented.join(', ')}. Accept only if that’s true.</p> : null}
                <div className="row"><button className="btn primary sm" onClick={() => take(c)}>Accept</button><button className="btn sm" onClick={() => setChanges(changes.filter((x) => x !== c))}>Keep mine</button></div>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  )
}
