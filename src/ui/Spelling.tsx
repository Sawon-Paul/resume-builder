import { useEffect, useMemo, useState } from 'react'
import type { Resume } from '../model'
import { replaceWord, spellcheck, words, type Unknown } from '../review/spell'
import type { Update } from './store'

const KEY = 'words-ok'
const saved = (): string[] => {
  try {
    const x = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(x) ? x : []
  } catch { return [] }
}

export function Spelling({ resume, update }: { resume: Resume; update: Update }) {
  const [found, setFound] = useState<Unknown[]>([])
  const [ok, setOk] = useState(saved)
  const list = useMemo(() => words(resume), [resume])
  const key = list.join()
  useEffect(() => {
    let live = true
    if (!key) { setFound([]); return }
    const t = setTimeout(() => { void spellcheck(key.split(',')).then((f) => { if (live) setFound(f) }) }, 300)
    return () => { live = false; clearTimeout(t) }
  }, [key])
  const keep = (w: string) => {
    const next = [...ok, w]
    setOk(next)
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* remembered for this visit only */ }
  }
  const show = found.filter((f) => !ok.includes(f.word) && list.includes(f.word))
  if (!show.length) return null
  return (
    <div className="spelling">
      <h3>Words to double-check</h3>
      <p>These aren’t in the English dictionary. Pick a correction, or keep the word if it’s right.</p>
      <ul>
        {show.map((f) => (
          <li key={f.word}>
            <mark>{f.word}</mark>
            {f.ideas.map((i) => <button key={i} className="chip" onClick={() => update((r) => replaceWord(r, f.word, i))}>{i}</button>)}
            <button className="link" onClick={() => keep(f.word)}>It’s right</button>
          </li>
        ))}
      </ul>
    </div>
  )
}
