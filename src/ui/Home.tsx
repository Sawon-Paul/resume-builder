import { useEffect, useRef, useState, type DragEvent } from 'react'
import { blankResume, sampleResume, type Resume } from '../model'
import { ACCEPT, cloneResume, importFile, importText, type Imported } from '../import'
import { ReadError } from '../import/lines'
import { TEMPLATES } from '../pdf/templates'
import { APP_NAME, REPORT } from './App'
import { lang, setLang } from '../i18n'
import { Guide } from './Guide'
import { Icon } from './Icon'
import { deleteResume, listResumes, loadResume, saveResume } from './store'
import { download } from '../export'

export function Home({ onOpen }: { onOpen: (r: Resume, notes?: string[], imported?: boolean) => void }) {
  const [mine, setMine] = useState(listResumes)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [told, setTold] = useState('')
  const [over, setOver] = useState(false)
  const [paste, setPaste] = useState<string | null>(null)
  const [guide, setGuide] = useState(false)
  const [gone, setGone] = useState<Resume | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const live = useRef(true)
  useEffect(() => { live.current = true; return () => { live.current = false } }, [])

  const run = async (job: Promise<Imported>) => {
    setError(''); setTold(''); setBusy('Reading your file')
    try {
      const { resume, notes, all } = await job
      if (all) {
        // Never replace newer work with an older copy.
        const fresh = all.filter((r) => (loadResume(r.id)?.updatedAt ?? -1) < r.updatedAt)
        const ok = fresh.every(saveResume)
        setMine(listResumes())
        if (ok) setTold(fresh.length ? `Restored ${fresh.length} resume${fresh.length === 1 ? '' : 's'}.` : 'Everything in that backup is already here.')
        else setError('Not everything could be restored. Browser storage is full or blocked.')
        return
      }
      if (live.current) onOpen(resume, notes, true)
    } catch (e) {
      if (!(e instanceof ReadError)) console.warn(e)
      setError(e instanceof ReadError ? e.message : 'That file could not be read. It may be damaged. Try saving it again, or paste the text instead.')
    } finally { if (live.current) setBusy('') }
  }
  const take = (f?: File | null) => { if (f && !busy) run(importFile(f, setBusy)) }
  const drop = (e: DragEvent) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]) }
  const fresh = (template?: string) => {
    const r = blankResume()
    const t = TEMPLATES.find((x) => x.id === template)
    onOpen(t ? { ...r, design: { ...r.design, template: t.id, font: t.font, accent: t.accent, size: t.size, spacing: t.spacing, margin: t.margin } } : r)
  }

  if (guide) return <div className="home"><Guide onDone={(r) => onOpen(r)} onCancel={() => setGuide(false)} /></div>
  return (
    <div className="home" onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={(e) => { if (!e.relatedTarget) setOver(false) }} onDrop={drop}>
      <header className="top"><span className="brand"><img src="./icon.svg" alt="" width="28" height="28" />{APP_NAME}</span><button className="link" lang={lang === 'bn' ? 'en' : 'bn'} onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}>{lang === 'bn' ? 'English' : 'বাংলা'}</button></header>
      <main>
        <section className="hero">
          <div>
            <h1>Build a resume that gets read</h1>
            <p className="lead">Upload the one you have or start fresh. It finds the mistakes, fixes them, and gives you a clean PDF or Word file. Free, with no account.</p>
            <div className={'drop' + (over ? ' over' : '')} aria-busy={!!busy}>
              {busy ? <p className="busy" role="status"><span className="spin" />{busy}…</p> : (
                <>
                  <button className="btn primary big" onClick={() => input.current!.click()}><Icon n="upload" />Upload my resume</button>
                  <p>or drop it here. PDF, Word, ODT, RTF, text, or a photo of a printed one.</p>
                </>
              )}
              <input ref={input} type="file" accept={ACCEPT} hidden onChange={(e) => { take(e.target.files?.[0]); e.target.value = '' }} />
            </div>
            {error ? <p className="error" role="alert">{error}</p> : null}
            {told ? <p role="status"><strong>{told}</strong></p> : null}
            <div className="row">
              <button className="btn" onClick={() => { setGuide(true); scrollTo(0, 0) }}>Help me make one</button>
              <button className="btn" onClick={() => fresh()}>Blank resume</button>
              <button className="btn" onClick={() => setPaste(paste === null ? '' : null)} aria-expanded={paste !== null}>Paste text</button>
              <button className="btn" onClick={() => onOpen(sampleResume())}>See an example</button>
            </div>
            {paste !== null ? (
              <div className="paste">
                <label htmlFor="paste">Paste your resume or LinkedIn profile text</label>
                <textarea id="paste" rows={8} value={paste} onChange={(e) => setPaste(e.target.value)} autoFocus />
                <button className="btn primary" disabled={paste.trim().length < 20 || !!busy} onClick={() => run(importText(paste))}>Build from this text</button>
              </div>
            ) : null}
          </div>
          <Marked />
        </section>

        {mine.length || gone ? (
          <section>
            <h2>Your resumes</h2>
            <p className="soft">Saved in this browser only. Before you switch device or clear your browsing data, back them up. To restore, upload the backup file here.</p>
            {gone ? <p className="undo">Deleted “{gone.name}”. <button className="link" onClick={() => { saveResume(gone); setGone(null); setMine(listResumes()) }}>Undo</button></p> : null}
            <ul className="mine">
              {mine.map((r) => (
                <li key={r.id}>
                  <a href={'#/r/' + r.id}><strong>{r.name}</strong><span>{[r.basics.name, new Date(r.updatedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })].filter(Boolean).join(', ')}</span></a>
                  <button className="icon" title="Duplicate" aria-label={`Duplicate ${r.name}`} onClick={() => { saveResume(cloneResume(r)); setMine(listResumes()) }}><Icon n="copy" /></button>
                  <button className="icon" title="Delete" aria-label={`Delete ${r.name}`} onClick={() => { deleteResume(r.id); setGone(r); setMine(listResumes()) }}><Icon n="trash" /></button>
                </li>
              ))}
            </ul>
            {mine.length ? <button className="link" onClick={() => download(new Blob([JSON.stringify({ resumes: mine })], { type: 'application/json' }), 'All resumes backup.json')}>Back up all of them</button> : null}
          </section>
        ) : null}

        <section>
          <h2>Pick a look</h2>
          <p className="soft">Switch whenever you like. Your words stay put.</p>
          <ul className="templates">
            {TEMPLATES.map((t) => (
              <li key={t.id}><button onClick={() => fresh(t.id)}>
                <img src={`./templates/${t.id}.png`} alt="" width="420" height="594" loading="lazy" />
                <strong>{t.name}</strong><span>{t.blurb}</span>
              </button></li>
            ))}
          </ul>
        </section>

        <section className="facts">
          <div><h3>Your resume stays with you</h3><p>Files are read and built on your own device. Nothing is uploaded to a server.</p></div>
          <div><h3>Safe for hiring software</h3><p>Most templates use one plain column with real text, so application systems can read every word.</p></div>
          <div><h3>Works without internet</h3><p>After your first visit it opens offline. Choose “Install” or “Add to Home Screen” in your browser’s menu to keep it as an app.</p></div>
          <div><h3>No made-up claims</h3><p>Fixes correct and tighten what you wrote. Where a number would help, it asks you for it.</p></div>
        </section>
      </main>
      <footer>
        <a href="./ats-resume-checker/">ATS resume checker</a><a href="./pdf-resume-to-word/">PDF resume to Word</a><a href="./resume-with-no-experience/">First resume</a><a href="./cover-letter/">Cover letters</a><a href="./privacy/">Privacy</a><a href={REPORT} target="_blank" rel="noreferrer">Report a problem</a>
      </footer>
    </div>
  )
}

/** What the checker does, shown on a real-looking line or two. */
function Marked() {
  return (
    <figure className="marked" aria-label="Example of corrections made to a resume">
      <div className="sheet">
        <b>Store Supervisor</b><i>2019 – Present</i>
        <p><del>Responsible for managing a team of 12</del><ins>Manage a team of 12</ins></p>
        <p>Cut stock losses by 18% in one year</p>
        <p>Trained new staff in <del>custumer</del> <ins>customer</ins> service</p>
        <p><mark>Improved weekly sales</mark><small>By how much? Add a number.</small></p>
      </div>
    </figure>
  )
}
