import nspell from 'nspell'

// American and British: a word is fine if either one knows it.
const files = import.meta.glob('/node_modules/{dictionary-en,dictionary-en-gb}/index.{aff,dic}', { query: '?url', import: 'default', eager: true }) as Record<string, string>
const get = (n: string) => fetch(new URL(files[`/node_modules/${n}`], self.location.href)).then((r) => { if (!r.ok) throw new Error(n); return r.text() })
let dicts: Promise<{ correct(w: string): boolean; suggest(w: string): string[] }[]> | undefined
const load = () => (dicts ??= Promise.all(['dictionary-en', 'dictionary-en-gb'].map(async (d) => nspell(await get(d + '/index.aff'), await get(d + '/index.dic')))))

self.onmessage = async (e: MessageEvent<{ id: number; words: string[] }>) => {
  const { id, words } = e.data
  try {
    const ds = await load()
    const bad = words.filter((w) => !ds.some((d) => d.correct(w)))
    // Mostly unknown words means this isn't English: stay quiet.
    const foreign = bad.length > 3 && bad.length > words.length * 0.3
    const found = foreign ? [] : bad.slice(0, 20).map((word) => ({ word, ideas: [...new Set(ds.flatMap((d) => d.suggest(word).slice(0, 2)))].slice(0, 3) }))
    postMessage({ id, found })
  } catch {
    dicts = undefined
    postMessage({ id, found: [] })
  }
}
