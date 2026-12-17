// Reads foreign resumes and compares every field with the known answer.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { JOBS, LAYOUTS, PLAIN } from './fixtures.mjs'
import { launch, check, finish, openApp } from './harness.mjs'

mkdirSync('tests/out/in', { recursive: true })
const browser = await launch()
const p = await browser.newPage()
for (const [k, html] of Object.entries(LAYOUTS)) {
  await p.setContent('<!doctype html>' + html)
  await p.pdf({ path: `tests/out/in/${k}.pdf`, format: 'Letter', margin: k === 'sidebar' ? {} : { top: '40px', bottom: '40px', left: '50px', right: '50px' }, printBackground: true })
}
// a "scan": pixels only
await p.setViewportSize({ width: 816, height: 1056 })
await p.setContent('<!doctype html><style>body{padding:40px!important}</style>' + LAYOUTS.dates_right)
await p.screenshot({ path: 'tests/out/in/scan.png' })
const big = await browser.newPage({ deviceScaleFactor: 2.5, viewport: { width: 816, height: 1056 } })
await big.setContent('<!doctype html><style>body{padding:40px!important}</style>' + LAYOUTS.dates_right)
const shot = (await big.screenshot()).toString('base64')
await p.setContent(`<style>*{margin:0}</style><img style="width:816px" src="data:image/png;base64,${shot}">`)
await p.pdf({ path: 'tests/out/in/scan.pdf', format: 'Letter', printBackground: true })
writeFileSync('tests/out/in/plain.txt', PLAIN)
writeFileSync('tests/out/in/web.html', LAYOUTS.dates_right)
execFileSync('python', ['tests/make_docx.py', 'tests/out/in'])

const page = await openApp(browser)
const only = process.argv[2]
for (const f of ['dates_right.pdf', 'org_first.pdf', 'sidebar.pdf', 'dates_left.pdf', 'word_styles.docx', 'word_table.docx', 'plain.txt', 'web.html', 'scan.pdf', 'scan.png']) {
  if (only && !f.includes(only)) continue
  const b64 = readFileSync('tests/out/in/' + f).toString('base64')
  const r = await page.evaluate(async ([name, b64]) => {
    const { importFile } = await import('/src/import/index.ts')
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
    try { return await importFile(new File([bytes], name)) } catch (e) { return { error: String(e?.stack ?? e) } }
  }, [f, b64])
  writeFileSync(`tests/out/in/${f}.json`, JSON.stringify(r, null, 1))
  if (r.error) { check(f, 'imports', false, r.error); continue }
  const { basics: b, sections } = r.resume
  const eq = (what, got, want) => check(f, what, got === want, `got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`)
  eq('name', b.name, 'Daniel Reyes')
  eq('email', b.email, 'daniel.reyes@example.com')
  eq('phone', b.phone, '(512) 555-0147')
  eq('place', b.location, 'Austin, TX')
  eq('link', b.links.join(), 'linkedin.com/in/danielreyes')
  const jobs = sections.filter((s) => s.type === 'experience').flatMap((s) => s.entries)
  eq('job count', jobs.length, 2)
  JOBS.forEach((j, i) => {
    const e = jobs[i] ?? { bullets: [] }
    eq(`job ${i + 1} title`, e.title, j.t)
    eq(`job ${i + 1} company`, e.org, j.o)
    eq(`job ${i + 1} dates`, `${e.start} / ${e.end}`, i ? 'Jun 2016 / Dec 2019' : 'Jan 2020 / Present')
    eq(`job ${i + 1} bullets`, e.bullets.length, f.endsWith('.docx') ? 2 : j.b.length)
    if (!f.endsWith('.docx')) eq(`job ${i + 1} first bullet`, e.bullets[0], j.b[0])
  })
  const edu = sections.filter((s) => s.type === 'education').flatMap((s) => s.entries)
  eq('education count', edu.length, 1)
  eq('degree', edu[0]?.title, 'Bachelor of Science in Computer Science')
  eq('school', edu[0]?.org, 'University of Colorado Boulder')
  const skills = sections.filter((s) => s.type === 'skills').flatMap((s) => s.groups.flatMap((g) => g.tags))
  if (f === 'scan.png') eq('skill count', skills.length, 8) // screen resolution: a letter or two may be misread
  else eq('skills', skills.slice().sort().join(), 'AWS,Docker,Go,Kubernetes,Python,SQL,Terraform,TypeScript')
  check(f, 'no words lost', !r.notes.some((n) => /weren’t placed/.test(n)), r.notes.join(' '))
  if (f === 'org_first.pdf') check(f, 'unknown heading kept', sections.some((s) => s.type === 'custom' && /community talks/i.test(s.title)), sections.map((s) => s.title).join())
  if (f === 'sidebar.pdf') eq('languages', sections.find((s) => s.type === 'languages')?.groups.flatMap((g) => g.tags).join(), 'English,Spanish')
}
await finish(browser)
