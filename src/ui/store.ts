import { useCallback, useEffect, useRef, useState } from 'react'
import { sanitize, type Resume } from '../model'

const KEY = 'resume:'

export function listResumes(): Resume[] {
  const out: Resume[] = []
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)!
      if (k.startsWith(KEY)) try { out.push(sanitize(JSON.parse(localStorage.getItem(k)!))) } catch { /* skip a damaged entry */ }
    }
  } catch { /* storage blocked */ }
  return out.sort((a, b) => b.updatedAt - a.updatedAt)
}
export function loadResume(id: string): Resume | null {
  try { const t = localStorage.getItem(KEY + id); return t ? sanitize(JSON.parse(t)) : null } catch { return null }
}
/** False when the browser refused: storage is full or switched off. */
export function saveResume(r: Resume): boolean {
  try { localStorage.setItem(KEY + r.id, JSON.stringify(r)); return true } catch { return false }
}
export function deleteResume(id: string) { try { localStorage.removeItem(KEY + id) } catch { /* nothing stored */ } }

export type Update = (f: (r: Resume) => Resume, typing?: string) => void

/** The open resume, with undo and automatic saving. Keystrokes in one field undo as one step. */
export function useResume(initial: Resume) {
  const [h, setH] = useState({ past: [] as Resume[], now: initial, next: [] as Resume[] })
  const [saved, setSaved] = useState(true)
  const last = useRef({ key: '', at: 0 })
  const update: Update = useCallback((f, typing = '') => {
    const t = Date.now()
    const merge = !!typing && last.current.key === typing && t - last.current.at < 1500
    last.current = { key: typing, at: t }
    setH((x) => {
      const now = { ...f(x.now), updatedAt: t }
      return { past: merge ? x.past : [...x.past.slice(-99), x.now], now, next: [] }
    })
  }, [])
  const undo = useCallback(() => { last.current.key = ''; setH((x) => (x.past.length ? { past: x.past.slice(0, -1), now: x.past.at(-1)!, next: [x.now, ...x.next] } : x)) }, [])
  const redo = useCallback(() => { last.current.key = ''; setH((x) => (x.next.length ? { past: [...x.past, x.now], now: x.next[0], next: x.next.slice(1) } : x)) }, [])

  const latest = useRef(h.now)
  latest.current = h.now
  // What storage holds, as far as this tab knows. Never write unless something changed here:
  // a second tab may have saved newer work.
  const stored = useRef<Resume | null>(null)
  if (stored.current === null && loadResume(initial.id)) stored.current = initial
  const save = useCallback(() => {
    if (latest.current === stored.current) return true
    const ok = saveResume(latest.current)
    if (ok) stored.current = latest.current
    return ok
  }, [])
  useEffect(() => {
    const t = setTimeout(() => setSaved(save()), 300)
    return () => clearTimeout(t)
  }, [h.now, save])
  // Edited in another tab: show that version here, with undo to go back.
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key !== KEY + initial.id || !e.newValue) return
      const r = loadResume(initial.id)
      if (!r) return
      stored.current = r
      last.current.key = ''
      setH((x) => ({ past: [...x.past.slice(-99), x.now], now: r, next: [] }))
    }
    addEventListener('storage', sync)
    return () => removeEventListener('storage', sync)
  }, [initial.id])
  useEffect(() => {
    const flush = () => { save() }
    addEventListener('pagehide', flush)
    return () => { removeEventListener('pagehide', flush); flush() }
  }, [save])
  return { resume: h.now, update, undo, redo, canUndo: h.past.length > 0, canRedo: h.next.length > 0, saved }
}
