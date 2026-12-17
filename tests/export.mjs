// Every template and every format: export, read the file back, compare.
import { mkdirSync, writeFileSync } from 'node:fs'
import { launch, check, finish, openApp } from './harness.mjs'
mkdirSync('tests/out/export', { recursive: true })
const browser = await launch()
const page = await openApp(browser)
const run = (kind, template, format) => page.evaluate(async ([kind, template, format]) => {
  const [m, { exportAs }, { importFile }, { TEMPLATES }] = await Promise.all(['/src/model.ts', '/src/export/index.ts', '/src/import/index.ts', '/src/pdf/templates.ts'].map((u) => import(u)))
  const r = m.sampleResume()
  if (kind === 'world') {
    r.basics.name = 'Zoë Żółć-Nuñez'
    r.sections[0].text = 'Analyst fluent in R&D <budgets>, “quotes” and 50% {braces} \\ slashes. Ωmega, Привет, Tiếng Việt.'
    r.sections[1].entries[0].bullets = ['日本語の履歴書を作成しました', 'বাংলা ভাষায় কাজ করেছি', '한국어 이력서 작성', 'Café — naïve façade office efficient flow']
  }
  if (kind === 'long') {
    const e = r.sections[1].entries[0]
    r.sections[1].entries = Array.from({ length: 9 }, (_, i) => ({ ...e, id: 'e' + i, title: `Operations Manager ${i + 1}`, start: `Mar ${2021 - i * 2}`, end: i ? `Feb ${2023 - i * 2}` : 'Present', bullets: [...e.bullets, ...e.bullets.map((b) => b + ', again')] }))
  }
  if (template) { const t = TEMPLATES.find((x) => x.id === template); r.design = { ...r.design, template, font: t.font, accent: t.accent, size: t.size, spacing: t.spacing, margin: t.margin } }
  const t0 = performance.now()
  const { blob, name } = await exportAs(r, format)
  const ms = Math.round(performance.now() - t0)
  const b64 = await new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.readAsDataURL(blob) })
  let back = null, notes = []
  if (!/^(png|jpg)$/.test(format)) ({ resume: back, notes } = await importFile(new File([blob], name)))
  const shape = (x) => { const v = m.visible(x); return { ...Object.fromEntries(['name', 'title', 'email', 'phone', 'location'].map((k) => [k, v.basics[k]])), links: v.basics.links.map(m.prettyUrl), sections: v.sections.map((s) => [s.type, s.text, s.entries.map((e) => [e.title, e.org, e.location, e.start, e.end, e.bullets]), s.groups.map((g) => [g.name, g.tags])]) } }
  return { name, b64, ms, notes, want: shape(r), got: back && shape(back) }
}, [kind, template, format])

const compare = (label, { want, got, notes }, ordered = true) => {
  for (const k of ['name', 'title', 'email', 'phone', 'location']) check(label, k, want[k] === got[k], `got ${JSON.stringify(got[k])}, want ${JSON.stringify(want[k])}`)
  check(label, 'links', want.links.join() === got.links.join(), got.links.join())
  for (const [i, s] of want.sections.entries()) {
    const g = ordered ? got.sections[i] : got.sections.find((x) => x[0] === s[0])
    check(label, 'section ' + s[0], JSON.stringify(g) === JSON.stringify(s), `\n   got  ${JSON.stringify(g)}\n   want ${JSON.stringify(s)}`)
  }
  check(label, 'nothing lost', !notes.length, notes.join())
}
const T = process.argv[2] ? [process.argv[2]] : ['modern', 'classic', 'executive', 'compact', 'technical', 'academic', 'margin', 'banner', 'sidebar', 'duo']
let slow = 0
for (const t of T) for (const kind of ['sample', 'long', 'world']) {
  const r = await run(kind, t, 'pdf')
  slow = Math.max(slow, r.ms)
  writeFileSync(`tests/out/export/${t}-${kind}.pdf`, Buffer.from(r.b64, 'base64'))
  // Bengali vowel signs come out of any PDF in drawing order, so only check the word is there.
  if (kind === 'world') { const b = r.got.sections.find((s) => s[0] === 'experience')?.[2][0]?.[5]; check(`pdf ${t}`, 'Bengali readable', /বাংলা ভাষায়/.test(b?.[1])); if (b) b[1] = r.want.sections[1][2][0][5][1] }
  compare(`pdf ${t} ${kind}`, r, !['sidebar', 'duo'].includes(t))
}
for (const f of ['docx', 'odt', 'rtf', 'txt', 'md', 'html', 'json', 'jsonresume']) for (const kind of ['sample', 'world']) {
  const r = await run(kind, '', f)
  writeFileSync(`tests/out/export/${kind}-${r.name.replace(/[^\x20-\x7e]/g, '_')}`, Buffer.from(r.b64, 'base64'))
  if (f === 'jsonresume') { check(f, 'jobs', r.got.sections.find((s) => s[0] === 'experience')?.[2].length === 2); continue }
  compare(`${f} ${kind}`, r)
}
for (const f of ['png', 'jpg']) { const r = await run('sample', '', f); writeFileSync(`tests/out/export/picture.${f}`, Buffer.from(r.b64, 'base64')); check(f, 'has content', r.b64.length > 50000) }
console.log('slowest PDF', slow, 'ms')
check('console', 'no errors', !page.errors.length, page.errors.slice(0, 4).join('\n'))
await finish(browser)
