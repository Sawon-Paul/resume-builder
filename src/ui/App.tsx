import { Component, Suspense, lazy, useCallback, useEffect, useState, type ReactNode } from 'react'
import type { Resume } from '../model'
import { Home } from './Home'
import { loadResume, saveResume } from './store'

// The PDF engine is large, so it loads only once a resume is open.
const Editor = lazy(() => import('./Editor').then((m) => ({ default: m.Editor })))

export const APP_NAME = 'Resume Builder'
/** Opens a public form, so the template warns against pasting personal details. */
export const REPORT = 'https://github.com/Sawon-Paul/resume-builder/issues/new?title=Problem:%20&body=' + encodeURIComponent('What did you do?\n\n\nWhat went wrong?\n\n\nWhich browser and device?\n\n\n(This page is public. Please do not attach your resume or paste personal details.)')

export interface Opened { resume: Resume; notes: string[]; imported: boolean }

export function App() {
  const [open, setOpen] = useState<Opened | null>(null)
  const sync = useCallback(() => {
    const id = /^#\/r\/(\w+)/.exec(location.hash)?.[1]
    setOpen((cur) => {
      if (!id) return null
      if (cur?.resume.id === id) return cur
      const r = loadResume(id)
      return r ? { resume: r, notes: [], imported: false } : null
    })
  }, [])
  useEffect(() => {
    sync()
    addEventListener('hashchange', sync)
    return () => removeEventListener('hashchange', sync)
  }, [sync])

  const start = (resume: Resume, notes: string[] = [], imported = false) => {
    saveResume(resume)
    // Ask the browser not to clear saved resumes when it runs short of space.
    navigator.storage?.persist?.().catch(() => {})
    setOpen({ resume, notes, imported })
    location.hash = '#/r/' + resume.id
    scrollTo(0, 0)
  }
  return <Guard key={open?.resume.id ?? 'home'}>{open ? <Suspense fallback={<p className="loading" role="status">Opening your resume…</p>}><Editor key={open.resume.id} opened={open} /></Suspense> : <Home onOpen={start} />}</Guard>
}

/** If a screen crashes, say so and offer a way on instead of a blank page. */
class Guard extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError() { return { broken: true } }
  componentDidCatch(e: unknown) { console.error(e) }
  render() {
    if (!this.state.broken) return this.props.children
    return (
      <main className="guide" role="alert">
        <h1>Something went wrong on this page</h1>
        <p>Your resumes are still saved in this browser.</p>
        <div className="row">
          <button className="btn primary" onClick={() => location.reload()}>Try again</button>
          <button className="btn" onClick={() => { location.hash = ''; location.reload() }}>All resumes</button>
          <a href={REPORT} target="_blank" rel="noreferrer">Report a problem</a>
        </div>
      </main>
    )
  }
}
