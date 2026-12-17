// Work must never be lost: two tabs, backups, crashes, and updates while the site is open.
import { mkdirSync } from 'node:fs'
import { launch, check, finish, url } from './harness.mjs'
mkdirSync('tests/out/safety', { recursive: true })
const browser = await launch()
const ok = (w, v, d) => check('safety', w, v, d)
const U = await url()
const fresh = async () => { const c = await browser.newContext({ acceptDownloads: true }); const p = await c.newPage(); await p.goto(U); await p.waitForSelector('h1'); return [c, p] }
const ready = (p) => p.waitForSelector('.preview[data-state=ok] canvas', { timeout: 30000 })
const stored = (p, id) => p.evaluate((i) => JSON.parse(localStorage.getItem('resume:' + i)), id)

// two tabs
const [ctx, a] = await fresh()
await a.getByRole('button', { name: 'See an example' }).click(); await ready(a)
const id = (await a.evaluate(() => location.hash)).slice(4)
const b = await ctx.newPage(); await b.goto(U + '#/r/' + id); await ready(b)
await b.getByLabel('Full name').fill('Edited In B'); await b.waitForTimeout(700)
ok('other tab shows the edit', (await a.getByLabel('Full name').inputValue()) === 'Edited In B')
await a.getByRole('button', { name: 'Undo' }).click(); await a.waitForTimeout(600)
ok('undo works across tabs', (await stored(a, id)).basics.name === 'Maya Okafor' && (await b.getByLabel('Full name').inputValue()) === 'Maya Okafor')
await b.getByLabel('Full name').fill('Final'); await b.waitForTimeout(700)
await a.close({ runBeforeUnload: true }); await b.waitForTimeout(300)
ok('closing the older tab keeps newer work', (await stored(b, id)).basics.name === 'Final')
// typed and left at once
await b.getByLabel('Full name').fill('Last second'); await b.reload(); await ready(b)
ok('leaving right after typing still saves', (await stored(b, id)).basics.name === 'Last second')

// back up everything, restore elsewhere
await b.getByRole('link', { name: 'All resumes' }).click()
await b.getByRole('button', { name: /^Duplicate/ }).click()
const [d] = await Promise.all([b.waitForEvent('download'), b.getByRole('button', { name: 'Back up all of them' }).click()])
const file = 'tests/out/safety/all.json'; await d.saveAs(file)
const [ctx2, c] = await fresh()
await c.locator('.drop input').setInputFiles(file)
await c.getByText('Restored 2 resumes.').waitFor({ timeout: 5000 }).catch(() => {})
ok('restores every resume', (await c.locator('.mine li').count()) === 2 && (await stored(c, id)).basics.name === 'Last second')
await c.evaluate((i) => { const k = 'resume:' + i, r = JSON.parse(localStorage.getItem(k)); r.basics.name = 'Newer'; r.updatedAt = Date.now() + 5; localStorage.setItem(k, JSON.stringify(r)) }, id)
await c.locator('.drop input').setInputFiles(file)
await c.getByText('already here').waitFor({ timeout: 5000 }).catch(() => {})
ok('an old backup never replaces newer work', (await stored(c, id)).basics.name === 'Newer')

// crash, and a missing file after an update
await c.route('**/src/ui/Editor.tsx*', (r) => r.abort())
await c.locator('.mine a').first().click()
await c.getByRole('heading', { name: 'Something went wrong on this page' }).waitFor({ timeout: 10000 }).catch(() => {})
ok('a crash shows a way on', await c.getByRole('button', { name: 'Try again' }).isVisible())
await c.screenshot({ path: 'tests/out/safety/crash.png' })
await c.unroute('**/src/ui/Editor.tsx*')
await c.getByRole('button', { name: 'Try again' }).click()
ok('trying again recovers', await ready(c).then(() => true, () => false))
await c.evaluate(() => { window.before = true; dispatchEvent(new Event('vite:preloadError')) })
await c.waitForFunction(() => !window.before, null, { timeout: 8000 }).catch(() => {})
ok('an update reloads the page once', !(await c.evaluate(() => window.before)))
await c.waitForSelector('h2')
await c.evaluate(() => { window.before = true; dispatchEvent(new Event('vite:preloadError')) })
await c.waitForTimeout(1200)
ok('but never in a loop', await c.evaluate(() => window.before === true))
await ctx.close(); await ctx2.close()
await finish(browser)
