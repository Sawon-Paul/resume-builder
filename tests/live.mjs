// Checks the published site: node tests/live.mjs
import { launch, check, finish } from './harness.mjs'
const U = 'https://sawon-paul.github.io/resume-builder/'
const b = await launch(), p = await b.newPage(), bad = [], out = []
p.on('pageerror', (e) => bad.push(String(e)))
p.on('response', (r) => { if (r.status() >= 400) bad.push(r.url()) })
p.on('request', (r) => { if (/^https?:/.test(r.url()) && !r.url().startsWith(U)) out.push(r.url()) })
const ready = () => p.waitForSelector('.preview[data-state=ok] canvas', { timeout: 60000 }).then(() => true, () => false)
for (const f of ['word_styles.docx', 'dates_right.pdf', '../../hard/bd_wrapped.pdf']) { await p.goto(U); await p.locator('.drop input').setInputFiles('tests/out/in/' + f); check('live', 'opens ' + f, await ready()) }
await p.goto(U)
await p.getByRole('button', { name: 'Paste text' }).click()
await p.locator('#paste').fill('Ann Lee\nann@example.com\n\nEXPERIENCE\nClerk, Acme\nJan 2020 - Present\n- Sorted the shelfs and answered letters from customers every morning')
await p.getByRole('button', { name: 'Build from this text' }).click()
check('live', 'spelling', await p.waitForSelector('.spelling mark', { timeout: 40000 }).then((m) => m.innerText(), () => '') === 'shelfs')
const [d] = await Promise.all([p.waitForEvent('download'), (async () => { await p.getByRole('button', { name: 'Download', exact: true }).click(); await p.locator('.menu button').nth(1).click() })()])
check('live', 'downloads Word', d.suggestedFilename().endsWith('.docx'))
await p.goto(U)
await p.getByRole('button', { name: 'বাংলা' }).click()
check('live', 'Bengali menus', await p.getByRole('button', { name: 'একটি নমুনা দেখুন' }).waitFor({ timeout: 15000 }).then(() => true, () => false))
check('live', 'nothing missing', !bad.length, bad.join('\n'))
check('live', 'no request leaves the site', !out.length, out.join('\n'))
await finish(b)
