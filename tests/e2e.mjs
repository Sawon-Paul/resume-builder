// Uses the site the way a person does, in a real browser.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { launch, check, finish, openApp, url } from './harness.mjs'
mkdirSync('tests/out/ui', { recursive: true })
const browser = await launch()
const page = await openApp(browser, { acceptDownloads: true })
const shot = (p, n) => p.screenshot({ path: `tests/out/ui/${n}.png` })
const ready = (p) => p.waitForSelector('.preview[data-state=ok] canvas', { state: 'attached', timeout: 20000 })
const score = async () => +(await page.locator('.tabs .score').innerText())
const ok = (what, v, d) => check('ui', what, v, d)
await shot(page, 'home')
ok('template pictures load', await page.evaluate(() => Promise.all([...document.querySelectorAll('.templates img')].map((i) => { i.loading = 'eager'; return i.decode().then(() => 1, () => 0) })).then((a) => a.length === 11 && a.every(Boolean))))

// a messy resume, pasted
const MESSY = `maria lopez
maria.lopez@example.com | +1 555 010 2233 | Miami, FL

WORK EXPERIENCE
Sales Assistant, Coral Retail Group
03/2018 - 12/2019
- responsible for managing the fitting rooms and custumer returns
- I handled cash  and card payments
- Team player with excellent communication skills.

Store Supervisor, Coral Retail Group
January 2020 - Present
- Responsible for training new staff on javascript based till system
- Managed stock for 3 branches
- Managed stock for 3 branches

EDUCATION
High School Diploma, Coral Gables High School
2014 - 2017

SKILLS
excel, Excel, photoshop, customer service
`
await page.getByRole('button', { name: 'Paste text' }).click()
await page.locator('#paste').fill(MESSY)
await page.getByRole('button', { name: 'Build from this text' }).click()
await ready(page)
const before = await score()
await shot(page, 'check-before')
ok('messy resume scores low', before < 70, before)
const titles = (await page.locator('.issues h3').allInnerTexts()).join('\n')
for (const t of ['spelling mistake', 'strong verb', 'newest first', 'appears twice', 'listed twice', 'usual capitals', 'lowercase', 'summary', 'Overused']) ok('finds: ' + t, titles.includes(t), titles)
await page.getByRole('button', { name: 'Fix everything possible' }).click()
await page.waitForSelector('.toast')
const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('resume:' + location.hash.slice(4))))
await page.waitForTimeout(1500)
const after = await score()
ok('fixing raises the score', after > before + 15, `${before} → ${after}`)
let r = await stored()
const jobs = r.sections.find((s) => s.type === 'experience').entries
writeFileSync('tests/out/fixed.json', JSON.stringify(r, null, 1))
ok('name capitalised', r.basics.name === 'Maria Lopez', r.basics.name)
ok('newest job first', jobs[0].title === 'Store Supervisor' && jobs[0].start === 'Jan 2020', JSON.stringify(jobs[0]))
ok('present tense for current job', jobs[0].bullets[0] === 'Train new staff on JavaScript based till system', jobs[0].bullets[0])
ok('past tense for old job', jobs[1].bullets[0] === 'Managed the fitting rooms and customer returns', jobs[1].bullets[0])
ok('I removed', jobs[1].bullets[1] === 'Handled cash and card payments', jobs[1].bullets[1])
ok('repeat removed', jobs[0].bullets.length === 2, jobs[0].bullets.join('|'))
ok('skills deduplicated', r.sections.find((s) => s.type === 'skills').groups[0].tags.join() === 'Excel,Photoshop,customer service', r.sections.find((s) => s.type === 'skills').groups[0].tags.join())
ok('summary only uses known facts', /Coral Retail Group/.test(r.sections.find((s) => s.type === 'summary')?.text), r.sections.find((s) => s.type === 'summary')?.text)
ok('no second fix round needed', !(await page.getByRole('button', { name: 'Fix everything possible' }).count()))
await ready(page); await shot(page, 'check-after')
await page.getByRole('button', { name: 'Undo' }).click()
await page.waitForTimeout(700)
ok('one undo restores everything', (await stored()).basics.name.toLowerCase() === 'maria lopez' && (await score()) === before, await score())
await page.getByRole('button', { name: 'Redo' }).click()

// what software sees
await page.getByRole('button', { name: 'Read my PDF' }).click()
await page.waitForFunction(() => /Maria Lopez/.test(document.querySelector('.seen pre')?.textContent ?? ''), null, { timeout: 10000 }).catch(() => {})
ok('reads the PDF back', /Store Supervisor/.test(await page.locator('.seen pre').innerText()))

// go to an issue
await page.locator('.issues li').filter({ hasText: 'number' }).getByRole('button').last().click()
await page.waitForTimeout(500)
ok('“Go there” opens the right entry', await page.evaluate(() => !!document.activeElement.closest('.card')))

// editing
await page.getByRole('tab', { name: 'Content' }).click()
const open = async (n) => { const b = page.locator('.boxhead h2 button').filter({ hasText: new RegExp('^' + n + '$') }); if ((await b.getAttribute('aria-expanded')) === 'false') await b.click() }
await open('Your details')
await page.getByLabel('Full name').fill('Maria C. Lopez')
await open('Work Experience')
await page.getByRole('button', { name: 'Add a job' }).click()
const card = page.locator('.card').first()
await card.getByLabel('Job title').fill('Regional Manager')
await card.getByLabel('Company').fill('Coral Retail Group')
await card.getByRole('textbox', { name: 'Bullet point 1' }).fill('Opened 4 stores')
await card.getByRole('textbox', { name: 'Bullet point 1' }).press('Enter')
await page.keyboard.type('Hired 30 people')
await shot(page, 'content')
await page.waitForTimeout(500)
r = await stored()
ok('Enter makes a new bullet', r.sections.find((s) => s.type === 'experience').entries[0].bullets.join('|') === 'Opened 4 stores|Hired 30 people', JSON.stringify(r.sections.find((s) => s.type === 'experience').entries[0].bullets))
await open('Skills')
await page.locator('.box.open .card textarea').last().fill('Excel, Photoshop, Customer service, Rotas (Deputy, Planday), ')
await page.waitForTimeout(500)
ok('commas in brackets stay together', (await stored()).sections.find((s) => s.type === 'skills').groups[0].tags.length === 4)
ok('typing is left alone', (await page.locator('.box.open .card textarea').last().inputValue()).endsWith('Planday), '))
await page.getByRole('button', { name: 'Projects' }).click()
await page.getByRole('button', { name: 'Hide Education' }).click()
await page.getByRole('button', { name: 'Move Skills up' }).click()
await page.waitForTimeout(500)
r = await stored()
ok('section added, hidden and moved', r.sections.some((s) => s.type === 'projects') && r.sections.find((s) => s.type === 'education').hidden && r.sections.findIndex((s) => s.type === 'skills') < r.sections.findIndex((s) => s.type === 'education'))
await page.getByRole('button', { name: 'Show Education' }).click()

// photo
await open('Your details')
await page.locator('.photo input[type=file]').setInputFiles('tests/out/in/scan.png')
await page.waitForSelector('.photo img')

// design
await page.getByRole('tab', { name: 'Design' }).click()
for (const t of ['Sidebar', 'Classic', 'Banner', 'Duo']) { await page.locator('.templates button', { hasText: t }).click(); await page.waitForTimeout(450); await ready(page); await shot(page, 'design-' + t.toLowerCase()) }
await page.getByRole('button', { name: 'Make it ATS-safe' }).click()
await page.waitForTimeout(800); await ready(page)
r = await stored()
ok('ATS-safe switches template and hides photo', r.design.template === 'modern' && !r.basics.showPhoto)

// job match
await page.getByRole('tab', { name: 'Job and letter' }).click()
await page.getByLabel('Job advert').fill('We need a Retail Manager with experience in inventory management, customer service, Excel, Salesforce and staff scheduling. Merchandising and budgeting skills preferred. Knowledge of Shopify POS is a plus.')
await page.waitForSelector('.matchline'); await shot(page, 'job')
await page.getByRole('button', { name: 'Salesforce' }).click()
await page.waitForTimeout(500)
ok('job keyword added to skills', (await stored()).sections.find((s) => s.type === 'skills').groups[0].tags.includes('Salesforce'))

// cover letter
await page.getByLabel('Job title').fill('Retail Manager')
await page.getByLabel('Employer').fill('Palm Stores')
await page.getByRole('button', { name: 'Write a first draft' }).click()
const letter = await page.getByLabel('Your letter').inputValue()
ok('letter uses known facts', /Retail Manager position at Palm Stores/.test(letter) && /Opened 4 stores/.test(letter) && /Maria C. Lopez$/.test(letter), letter)
ok('letter shows what is left to write', (await page.locator('.letter mark').count()) === 1)
for (const n of ['Download letter as PDF', 'Word', 'Text']) {
  const [d] = await Promise.all([page.waitForEvent('download'), page.locator('.letter').getByRole('button', { name: n, exact: true }).click()])
  await d.saveAs('tests/out/ui/' + d.suggestedFilename())
  ok('letter: ' + n, readFileSync('tests/out/ui/' + d.suggestedFilename()).length > 300)
}
await page.locator('.letter').scrollIntoViewIfNeeded(); await shot(page, 'letter')

// rewording through an outside AI chat
await page.getByRole('tab', { name: 'Check' }).click()
await page.evaluate(() => { window.copied = ''; navigator.clipboard.writeText = async (t) => { window.copied = t } })
await page.getByRole('button', { name: 'Copy the request' }).click()
await page.waitForTimeout(200)
const req = await page.evaluate(() => window.copied)
ok('request leaves out contact details', req.includes('Opened 4 stores') && !/Lopez|@|555/.test(req), req)
const n1 = /\[(\d+)\] Opened 4 stores/.exec(req)[1], n2 = /\[(\d+)\] Hired 30 people/.exec(req)[1]
await page.getByLabel('Paste it into the chat, then paste the answer here').fill(`Sure!\n[${n1}] Launched 4 new stores\n**[${n2}]** Recruited 30 people, cutting turnover 25%`)
await page.getByRole('button', { name: 'Show the changes' }).click()
ok('warns about an invented number', (await page.locator('.reword .error').innerText()).includes('25'))
await page.locator('.reword').scrollIntoViewIfNeeded(); await shot(page, 'reword')
await page.locator('.reword li').first().getByRole('button', { name: 'Accept' }).click()
await page.locator('.reword li').first().getByRole('button', { name: 'Keep mine' }).click()
await page.waitForTimeout(500)
ok('only accepted changes are used', (await stored()).sections.find((s) => s.type === 'experience').entries[0].bullets.join('|') === 'Launched 4 new stores|Hired 30 people')

// downloads
for (const f of ['PDF', 'Word (.docx)', 'OpenDocument (.odt)', 'Rich text (.rtf)', 'Plain text (.txt)', 'Web page (.html)', 'Markdown (.md)', 'Picture (.png)', 'Picture (.jpg)', 'Backup (.json)', 'JSON Resume']) {
  await page.getByRole('button', { name: 'Download', exact: true }).click()
  if (f === 'PDF') await shot(page, 'menu')
  const [d] = await Promise.all([page.waitForEvent('download'), page.locator('.menu button').filter({ has: page.locator('strong', { hasText: new RegExp('^' + f.replace(/[().]/g, '\\$&') + '$') }) }).click()])
  const path = 'tests/out/ui/' + d.suggestedFilename()
  await d.saveAs(path)
  ok('downloads ' + f, existsSync(path) && readFileSync(path).length > 400 && path.includes('Maria C. Lopez Resume'), path)
  await page.waitForSelector('.menu', { state: 'detached' })
}

// saved between visits
await page.reload(); await ready(page)
ok('survives reload', (await stored()).basics.name === 'Maria C. Lopez')
await page.getByRole('link', { name: 'All resumes' }).click()
await page.waitForSelector('.mine')
await page.getByRole('button', { name: /^Duplicate/ }).click()
ok('duplicate', (await page.locator('.mine li').count()) === 2)
await page.getByRole('button', { name: /^Delete/ }).first().click()
ok('delete', (await page.locator('.mine li').count()) === 1)
await page.getByRole('button', { name: 'Undo' }).click()
ok('delete can be undone', (await page.locator('.mine li').count()) === 2)

// uploads
const up = page.locator('.drop input')
for (const [n, body, want] of [['old.doc', Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 1, 1, 1, 1]), '.docx'], ['empty.pdf', Buffer.alloc(0), 'empty'], ['bad.pdf', Buffer.from('%PDF-1.4 broken'), 'damaged'], ['x.xyz', Buffer.from('hello there'), 'supported'], ['a.json', Buffer.from('{"a":1}'), 'JSON'], ['short.txt', Buffer.from('hi'), 'No readable']]) {
  await up.setInputFiles({ name: n, mimeType: '', buffer: body })
  const t = await page.waitForFunction((w) => { const e = document.querySelector('.error')?.textContent ?? ''; return e.includes(w) && e }, want, { timeout: 6000 }).then((h) => h.jsonValue(), () => null)
  ok('clear message for ' + n, t, await page.locator('.error').innerText().catch(() => 'none'))
}
await up.setInputFiles('tests/out/in/sidebar.pdf'); await ready(page); await shot(page, 'uploaded')
ok('upload opens on Check', (await page.getByRole('tab', { name: 'Check' }).getAttribute('aria-selected')) === 'true')
ok('no errors in the console', !page.errors.filter((e) => !/InvalidPDF/.test(e)).length, page.errors.join('\n').slice(0, 800))

// phone, dark
const phone = await openApp(browser, { viewport: { width: 375, height: 740 }, colorScheme: 'dark', isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
const wide = () => phone.evaluate(() => document.documentElement.scrollWidth - innerWidth)
ok('phone home fits', (await wide()) <= 0, await wide()); await shot(phone, 'phone-home')
await phone.getByRole('button', { name: 'See an example' }).click()
await phone.waitForSelector('.panel')
for (const t of ['Content', 'Design', 'Check', 'Job and letter']) { await phone.getByRole('tab', { name: t }).click(); await phone.waitForTimeout(250); ok('phone fits ' + t, (await wide()) <= 0, await wide()); await shot(phone, 'phone-' + t.split(' ')[0].toLowerCase()) }
await phone.getByRole('button', { name: 'See my resume' }).click()
await phone.waitForTimeout(900); await shot(phone, 'phone-preview')
ok('phone preview visible', await phone.locator('.pages canvas').first().isVisible())
ok('sample scores well', +(await phone.locator('.tabs .score').textContent()) >= 90, await phone.locator('.tabs .score').textContent())
ok('no phone errors', !phone.errors.length, phone.errors.join('\n').slice(0, 500))
await finish(browser)
