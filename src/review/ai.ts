import type { Resume } from '../model'

/** Free rewording through any AI chat the person already uses: we write the request, they paste the answer back. */
export interface Change { key: string; before: string; after: string; invented: string[] }
interface Item { key: string; text: string; context: string }

function items(r: Resume): Item[] {
  return r.sections.filter((s) => !s.hidden).flatMap((s) => [
    ...(s.kind === 'text' && s.text.trim() ? [{ key: s.id, text: s.text.replace(/\s+/g, ' ').trim(), context: s.title }] : []),
    ...s.entries.flatMap((e) => e.bullets.map((b, i) => ({ key: `${e.id}/${i}`, text: b.replace(/\s+/g, ' ').trim(), context: e.title || s.title })).filter((x) => x.text)),
  ])
}

/** Leaves out name, email, phone and links: the AI doesn't need them. */
export function aiRequest(r: Resume, ad = ''): string {
  let last = ''
  const lines = items(r).flatMap((x, i) => {
    const head = x.context !== last ? ['', `(${x.context})`] : []
    last = x.context
    return [...head, `[${i + 1}] ${x.text}`]
  })
  return `Improve the wording of these resume lines${r.basics.title ? ` for a ${r.basics.title}` : ''}.

Rules:
- Start each bullet point with a strong verb and keep it under 30 words.
- Use only facts that are already there. Do not add numbers, tools, results or claims.
- Keep the same language. Do not use "I" or "my".
- Reply with the same numbers in square brackets, one line each, and nothing else.
${ad.trim() ? `\nThe job I am applying for:\n${ad.trim().slice(0, 4000)}\n` : ''}${lines.join('\n')}
`
}

const numbers = (t: string) => t.match(/\d+(?:[.,]\d+)*/g) ?? []

export function readAnswer(r: Resume, answer: string): Change[] {
  const list = items(r)
  const out = new Map<number, string>()
  for (const m of answer.matchAll(/^[\s>*-]*\**\[(\d{1,3})\]\**[:.]?\s*(.+)$/gm)) out.set(+m[1], m[2].replace(/\*\*/g, '').trim())
  return list.flatMap((x, i) => {
    const after = out.get(i + 1)
    if (!after || after === x.text) return []
    const had = new Set(numbers(x.text))
    return [{ key: x.key, before: x.text, after, invented: numbers(after).filter((n) => !had.has(n)) }]
  })
}

export function applyChange(r: Resume, c: Change): Resume {
  const same = (t: string) => t.replace(/\s+/g, ' ').trim() === c.before
  return {
    ...r,
    sections: r.sections.map((s) => (s.id === c.key && same(s.text) ? { ...s, text: c.after } : {
      ...s, entries: s.entries.map((e) => (c.key.startsWith(e.id + '/') ? { ...e, bullets: e.bullets.map((b, i) => (`${e.id}/${i}` === c.key && same(b) ? c.after : b)) } : e)),
    })),
  }
}
