/**
 * Menus in other languages. Components are written in plain English; the JSX runtime next to this
 * file swaps each piece of text on its way to the page. Only web page elements are touched, never
 * the PDF, the exported files or what people type. Anything without a translation stays in English.
 */
export interface Words { exact: Record<string, string>; patterns: [RegExp, (...m: string[]) => string][] }
export type Lang = 'en' | 'bn'

const KEY = 'lang'
const read = (): Lang => { try { return localStorage.getItem(KEY) === 'bn' ? 'bn' : 'en' } catch { return 'en' } }
export const lang: Lang = typeof localStorage === 'undefined' ? 'en' : read()
let words: Words | null = null

export async function loadWords() {
  if (lang === 'en') return
  words = (await import('./bn')).bn
  document.documentElement.lang = lang
}
export function setLang(l: Lang) {
  try { localStorage.setItem(KEY, l) } catch { return }
  location.reload()
}

export function t(text: string): string {
  if (!words) return text
  const core = text.trim()
  if (!core) return text
  const hit = find(core)
  return hit === null ? text : text.replace(core, () => hit)
}
function find(s: string): string | null {
  const w = words!
  if (Object.hasOwn(w.exact, s)) return w.exact[s]
  if (s.length > 400) return null
  for (const [re, f] of w.patterns) {
    const m = re.exec(s)
    if (m) return f(...m.slice(1).map((x) => (x === undefined ? '' : find(x) ?? x)))
  }
  return null
}

const ATTRS = ['title', 'aria-label', 'placeholder', 'alt'] as const
const plain = (x: unknown) => typeof x === 'string' || typeof x === 'number'

/** Translate the props of one HTML element. */
export function translate(type: unknown, props: any): any {
  if (!words || !props || typeof type !== 'string' || !/^[a-z]/.test(type) || type === 'textarea') return props
  let out = props
  const put = (k: string, v: unknown) => { if (out === props) out = { ...props }; out[k] = v }
  for (const k of ATTRS) if (typeof props[k] === 'string') { const v = t(props[k]); if (v !== props[k]) put(k, v) }
  const c = props.children
  if (typeof c === 'string') { const v = t(c); if (v !== c) put('children', v) }
  else if (Array.isArray(c)) {
    // "Step {n} of 5" arrives in pieces: try it as one sentence first.
    if (c.length && c.every(plain)) {
      const whole = c.join(''), v = t(whole)
      if (v !== whole) { put('children', v); return out }
    }
    if (c.some((x) => typeof x === 'string')) {
      const v = c.map((x) => (typeof x === 'string' ? t(x) : x))
      if (v.some((x, i) => x !== c[i])) put('children', v)
    }
  }
  return out
}
