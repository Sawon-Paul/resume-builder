// The built site, served from a sub-folder as GitHub Pages does. Run "npm run build" first.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { launch, check, finish } from './harness.mjs'
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff': 'font/woff', '.woff2': 'font/woff2' }
const server = createServer(async (q, s) => {
  const p = decodeURIComponent(q.url.split('?')[0]).replace(/^\/sub\//, '') || 'index.html'
  try { const b = await readFile('dist/' + p); s.writeHead(200, { 'content-type': TYPE[extname(p)] ?? 'application/octet-stream' }); s.end(b) } catch { s.writeHead(404); s.end() }
}).listen(5210)
const browser = await launch(), page = await browser.newPage()
const bad = [], outside = []
page.on('pageerror', (e) => bad.push(String(e)))
page.on('response', (r) => { if (r.status() >= 400) bad.push(r.url()) })
page.on('request', (r) => { if (/^https?:/.test(r.url()) && !r.url().startsWith('http://localhost:5210/')) outside.push(r.url()) })
for (const f of ['dates_right.pdf', 'word_styles.docx', 'scan.png']) {
  await page.goto('http://localhost:5210/sub/')
  await page.locator('.drop input').setInputFiles('tests/out/in/' + f)
  const ok = await page.waitForSelector('.preview[data-state=ok] canvas', { timeout: 60000 }).then(() => true, () => false)
  check('built site', 'opens ' + f, ok, await page.locator('.error').innerText({ timeout: 500 }).catch(() => ''))
}
await page.evaluate(() => navigator.serviceWorker.ready)
await page.waitForFunction(async () => (await caches.keys()).length > 0 && !!(await caches.match('./')), null, { timeout: 30000 })
await page.goto('http://localhost:5210/sub/'); await page.waitForSelector('h1')
await page.context().setOffline(true)
await page.reload()
const off = await page.getByRole('button', { name: 'See an example' }).click({ timeout: 8000 }).then(() => page.waitForSelector('.preview[data-state=ok] canvas', { timeout: 15000 })).then(() => true, () => false)
check('built site', 'works offline', off)
await page.context().setOffline(false)
check('built site', 'nothing missing or failing', !bad.length, bad.join('\n'))
check('privacy', 'no request leaves the site', !outside.length, outside.join('\n'))
server.close()
await finish(browser)
