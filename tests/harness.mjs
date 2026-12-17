import { chromium } from 'playwright-core'
import { createServer } from 'vite'

let server
const results = []
export const launch = () => chromium.launch({ channel: 'chrome' })
export function check(group, what, ok, detail = '') {
  results.push(ok)
  if (!ok) console.log(`FAIL  ${group}: ${what}  ${detail}`)
}
export async function url() {
  if (!server) { server = await createServer({ server: { port: 5199 }, logLevel: 'error' }); await server.listen() }
  return 'http://localhost:5199/'
}
export async function openApp(browser, opts = {}) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, ...opts })
  page.errors = []
  page.on('pageerror', (e) => page.errors.push(String(e)))
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text()) })
  await page.goto(await url())
  await page.waitForSelector('h1')
  return page
}
export async function finish(browser) {
  await browser.close()
  await server?.close()
  const bad = results.filter((x) => !x).length
  console.log(`${results.length - bad} of ${results.length} checks passed`)
  process.exit(bad ? 1 : 0)
}
