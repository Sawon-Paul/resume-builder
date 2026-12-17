import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import type { Resume } from '../model'
import { addSkill, matchJob, showSkill } from '../review/job'
import { Letter } from './Letter'
import { Icon } from './Icon'
import type { Update } from './store'

export function Job({ resume, update }: { resume: Resume; update: Update }) {
  const key = 'job:' + resume.id
  const [ad, setAd] = useState(() => { try { return sessionStorage.getItem(key) ?? '' } catch { return '' } })
  useEffect(() => { try { sessionStorage.setItem(key, ad) } catch { /* kept in memory only */ } }, [ad, key])
  const slowAd = useDeferredValue(ad), slow = useDeferredValue(resume)
  const enough = slowAd.trim().length > 60
  const m = useMemo(() => (enough ? matchJob(slow, slowAd) : null), [slow, slowAd, enough])
  return (
    <div className="job">
      <h2>Match it to a job</h2>
      <p>Paste a job advert to see which of its key words your resume already has.</p>
      <label className="field"><span>Job advert</span><textarea rows={8} value={ad} onChange={(e) => setAd(e.target.value)} /></label>
      {enough && !m ? <p className="soft">Not enough skills were found in that text. Paste the full advert, including the requirements. This works best with adverts in English.</p> : null}
      {m ? (
        <>
          <p className="matchline"><b>{m.found.length} of {m.found.length + m.missing.length}</b> key words are in your resume.</p>
          {m.missing.length ? (
            <>
              <h3>Missing</h3>
              <p>Click to add one to your skills. Add only what you really have: you’ll be asked about it.</p>
              <div className="row">{m.missing.map((k) => <button key={k} className="chip" onClick={() => update((r) => addSkill(r, k))}><Icon n="plus" s={14} />{showSkill(k)}</button>)}</div>
            </>
          ) : null}
          {m.found.length ? (
            <>
              <h3>Already there</h3>
              <div className="row">{m.found.map((k) => <span key={k} className="chip has"><Icon n="check" s={14} />{showSkill(k)}</span>)}</div>
            </>
          ) : null}
        </>
      ) : null}
      <Letter resume={resume} update={update} ad={ad} />
    </div>
  )
}
