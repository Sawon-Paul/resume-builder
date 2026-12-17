import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import type { Resume } from '../model'
import { review } from '../review'
import { FORMATS, download, exportAs, type Format } from '../export'
import { REPORT, type Opened } from './App'
import { Content } from './Content'
import { DesignPanel } from './DesignPanel'
import { Check } from './Check'
import { Job } from './Job'
import { Icon } from './Icon'
import { Preview } from './Preview'
import { fitOnePage } from '../pdf/fit'
import { templateOf } from '../pdf/templates'
import { useResume } from './store'

const TABS = [['content', 'Content'], ['design', 'Design'], ['check', 'Check'], ['job', 'Job and letter']] as const
type Tab = (typeof TABS)[number][0]
export interface Target { at: string; entry?: string; n: number }

export const level = (n: number) => (n >= 80 ? 'good' : n >= 55 ? 'mid' : 'low')

export function Editor({ opened }: { opened: Opened }) {
  const { resume, update, undo, redo, canUndo, canRedo, saved } = useResume(opened.resume)
  const [tab, setTab] = useState<Tab>(opened.imported ? 'check' : 'content')
  const [pages, setPages] = useState(1)
  const [notes, setNotes] = useState(opened.notes)
  const [target, setTarget] = useState<Target | null>(null)
  const [toast, setToast] = useState('')
  const [showPreview, setShowPreview] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const slow = useDeferredValue(resume)
  const result = useMemo(() => review(slow, pages), [slow, pages])

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return
      const k = e.key.toLowerCase()
      if (k === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo() }
      else if (k === 'y') { e.preventDefault(); redo() }
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [undo, redo])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 6000)
    return () => clearTimeout(t)
  }, [toast])
  useEffect(() => {
    const before = document.title
    document.title = resume.name + ' – Resume Builder'
    return () => { document.title = before }
  }, [resume.name])

  const go = (t: Tab) => { setTab(t); setTarget(null); setShowPreview(false); panel.current?.scrollTo(0, 0) }
  const show = (at: string, entry?: string) => {
    if (at === 'design') return go('design')
    setShowPreview(false)
    setTab('content')
    setTarget({ at, entry, n: Date.now() })
  }

  const fit = async () => {
    try {
      const design = await fitOnePage(resume)
      if (design) update((r) => ({ ...r, design }))
      setToast(design ? 'Now on one page. Use undo at the top to go back.' : 'There’s too much text for one page. Trim a few lines first.')
    } catch (e) { console.error(e); setToast('That didn’t work. Please try again.') }
  }

  return (
    <div className={'editor' + (showPreview ? ' previewing' : '')}>
      <header className="bar">
        <a className="icon" href="#/" aria-label="All resumes" title="All resumes"><Icon n="back" /></a>
        <input className="docname" aria-label="Resume name" value={resume.name} onChange={(e) => update((r) => ({ ...r, name: e.target.value }), 'name')} />
        <span className={saved ? 'saved' : 'saved bad'} role="status">{saved ? 'Saved' : 'Not saved. Browser storage is full or blocked, so download a backup.'}</span>
        <button className="icon" onClick={undo} disabled={!canUndo} aria-label="Undo" title="Undo (Ctrl+Z)"><Icon n="undo" /></button>
        <button className="icon" onClick={redo} disabled={!canRedo} aria-label="Redo" title="Redo (Ctrl+Y)"><Icon n="redo" /></button>
        <Download resume={resume} onError={setToast} />
      </header>

      <div className="panel" ref={panel}>
        <div className="tabs" role="tablist" aria-label="Editor">
          {TABS.map(([id, label]) => (
            <button key={id} role="tab" id={'tab-' + id} aria-selected={tab === id} aria-controls="tabpanel" onClick={() => go(id)}>
              {label}{id === 'check' ? <span className="score" data-level={level(result.score)}>{result.score}</span> : null}
            </button>
          ))}
        </div>
        {notes.length ? (
          <div className="notes" role="status">
            <div><strong>Your file is ready to edit. Please check:</strong><ul>{notes.map((n) => <li key={n}>{n}</li>)}</ul><a href={REPORT} target="_blank" rel="noreferrer">Report a file that reads badly</a></div>
            <button className="icon" aria-label="Dismiss" onClick={() => setNotes([])}><Icon n="x" /></button>
          </div>
        ) : null}
        <div role="tabpanel" id="tabpanel" aria-labelledby={'tab-' + tab}>
          {tab === 'content' ? <Content resume={resume} update={update} target={target} />
            : tab === 'design' ? <DesignPanel resume={resume} update={update} toast={setToast} />
            : tab === 'check' ? <Check resume={resume} update={update} result={result} pages={pages} show={show} toast={setToast} />
            : <Job resume={resume} update={update} />}
        </div>
      </div>

      <Preview resume={resume} onPages={setPages} onFit={templateOf(resume.design.template).form || templateOf(resume.design.template).academic ? undefined : fit} />

      <button className="btn primary flip" onClick={() => setShowPreview(!showPreview)}>{showPreview ? 'Back to editing' : 'See my resume'}</button>
      {toast ? <div className="toast" role="status"><span>{toast}</span><button className="icon" aria-label="Dismiss" onClick={() => setToast('')}><Icon n="x" /></button></div> : null}
    </div>
  )
}

function Download({ resume, onError }: { resume: Resume; onError: (s: string) => void }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState<Format | null>(null)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const away = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false) }
    addEventListener('pointerdown', away)
    addEventListener('keydown', away)
    return () => { removeEventListener('pointerdown', away); removeEventListener('keydown', away) }
  }, [open])
  const save = async (f: Format) => {
    setBusy(f)
    try {
      const { blob, name } = await exportAs(resume, f)
      download(blob, name)
      setOpen(false)
    } catch (e) {
      console.error(e)
      onError('That file could not be made. Try again, or pick another format.')
    } finally { setBusy(null) }
  }
  return (
    <div className="download" ref={box}>
      <button className="btn primary" aria-expanded={open} onClick={() => setOpen(!open)}>Download<Icon n="chev" s={16} /></button>
      {open ? (
        <ul className="menu">
          {FORMATS.map((f) => <li key={f.id}><button disabled={!!busy} onClick={() => save(f.id)}><strong>{busy === f.id ? 'Making it…' : f.label}</strong><span>{f.note}</span></button></li>)}
        </ul>
      ) : null}
    </div>
  )
}
