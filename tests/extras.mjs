// Guided start, spelling, Bengali menus, right-to-left and Japanese PDFs, information pages.
import { mkdirSync, writeFileSync } from 'node:fs'
import { launch, check, finish, openApp, url } from './harness.mjs'
mkdirSync('tests/out/extras', { recursive: true })
const browser = await launch()
const ok = (what, v, d) => check('extras', what, v, d)
const shot = (p, n) => p.screenshot({ path: `tests/out/extras/${n}.png`, fullPage: true })
const ready = (p) => p.waitForSelector('.preview[data-state=ok] canvas', { state: 'attached', timeout: 20000 })
const stored = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('resume:' + location.hash.slice(4))))

// ---------- guided start
const page = await openApp(browser)
await page.getByRole('button', { name: 'Help me make one' }).click()
await page.getByLabel('Job title').fill('Shop Assistant')
await page.locator('label.chip', { hasText: 'Shop or cashier' }).click()
await shot(page, 'guide-1')
const next = () => page.getByRole('button', { name: 'Next' }).click()
await next()
await page.getByLabel('Full name').fill('Rina Das')
await page.getByLabel('Email').fill('rina@example.com')
await next()
await page.getByLabel('Job title').fill('Cashier')
await page.getByLabel('Company').fill('Corner Store')
await page.getByLabel('Start').fill('Mar 2022')
await page.getByLabel('I do this now').check()
await page.locator('.picks label').nth(0).click()
await page.locator('.picks label').nth(3).click()
await shot(page, 'guide-3')
await next()
await page.getByLabel('School').fill('City College')
await page.getByRole('button', { name: 'Back' }).click()
ok('going back keeps answers', (await page.getByLabel('Company').inputValue()) === 'Corner Store' && (await page.locator('.picks input:checked').count()) === 2)
await next(); await next()
await page.locator('label.chip', { hasText: 'Cash handling' }).click()
await page.getByLabel('Other skills').fill('Excel, Bengali typing')
await page.getByRole('button', { name: 'Make my resume' }).click()
await ready(page)
let r = await stored(page)
const sec = (t) => r.sections.find((s) => s.type === t)
ok('guide fills the resume', r.basics.name === 'Rina Das' && sec('experience').entries[0].end === 'Present' && sec('experience').entries[0].bullets.length === 2 && sec('education').entries[0].org === 'City College' && sec('skills').groups[0].tags.join() === 'Cash handling,Excel,Bengali typing', JSON.stringify(r))
await page.getByRole('tab', { name: 'Check' }).click()
ok('blanks are flagged', (await page.locator('.issues h3').allInnerTexts()).includes('Fill in the blanks before you send this'))
await shot(page, 'guide-result')

// ---------- ideas, spelling, grammar
await page.getByRole('tab', { name: 'Content' }).click()
await page.locator('.boxhead h2 button', { hasText: 'Experience' }).click()
await page.locator('.ideas summary').click()
const n0 = await page.locator('.bullet').count()
await page.locator('.ideas .chip').first().click()
ok('an idea becomes a bullet', (await page.locator('.bullet').count()) === n0 + 1)
await shot(page, 'ideas')
const box = (i) => page.locator('.bullet textarea').nth(i)
await box(0).fill('Organised a archive of the the recipts and labelled colour shelfs for Kowalski at kowalski.example')
await box(1).fill('Trained an user on a useful tool in an hour, then reorganized the zzqwarble')
await box(2).fill('Sold 40 tickets')
await page.getByRole('tab', { name: 'Check' }).click()
await page.waitForSelector('.spelling', { timeout: 30000 }).catch(() => {})
const marks = async () => (await page.locator('.spelling mark').allInnerTexts()).sort().join()
ok('finds unknown words, accepts US and UK, skips names', (await marks()) === 'recipts,shelfs,zzqwarble', await marks())
await shot(page, 'spelling')
const row = (w) => page.locator('.spelling li', { hasText: w })
ok('suggests the right word', (await row('recipts').locator('.chip').allInnerTexts()).includes('receipts'), (await row('recipts').locator('.chip').allInnerTexts()).join())
await row('recipts').locator('.chip', { hasText: /^receipts$/ }).click()
await row('zzqwarble').getByRole('button', { name: 'It’s right' }).click()
await page.waitForTimeout(900)
ok('corrected and kept words leave the list', (await marks()) === 'shelfs', await marks())
await page.locator('.issues li', { hasText: 'Small grammar slips' }).getByRole('button', { name: 'Correct grammar' }).click()
await page.waitForTimeout(500)
r = await stored(page)
ok('grammar fixed, good text untouched', sec('experience').entries[0].bullets.slice(0, 2).join('|') === 'Organised an archive of the receipts and labelled colour shelfs for Kowalski at kowalski.example|Trained a user on a useful tool in an hour, then reorganized the zzqwarble', sec('experience').entries[0].bullets.join('|'))

// ---------- academic CV and the Japanese form
const pdf = (fn) => page.evaluate(async (src) => {
  const [m, { renderPdf }, { readPdf, pdfjs, renderPage }, { TEMPLATES }, { review }] = await Promise.all(['/src/model.ts', '/src/pdf/render.tsx', '/src/import/pdf.ts', '/src/pdf/templates.ts', '/src/review/index.ts'].map((u) => import(u)))
  const r = m.sampleResume()
  const id = new Function('r', 'm', src)(r, m)
  const t = TEMPLATES.find((x) => x.id === id)
  r.design = { ...r.design, template: id, font: t.font, accent: t.accent, size: t.size, spacing: t.spacing, margin: t.margin }
  const data = await (await renderPdf(r)).arrayBuffer()
  const { lines } = await readPdf(data.slice(0))
  const doc = await pdfjs.getDocument({ data }).promise
  const c = await renderPage(doc, 1, 1.5)
  return { pages: doc.numPages, text: lines.map((l) => l.text).join('\n'), png: c.toDataURL().split(',')[1], issues: review(r, 5).issues.map((i) => i.id) }
}, fn)
const save = (n, x) => writeFileSync(`tests/out/extras/${n}.png`, Buffer.from(x.png, 'base64'))
const ja = await pdf(`Object.assign(r.basics, { name: '山田 花子', furigana: 'やまだ はなこ', birth: '1995-04-12', photo: '', wishes: '特になし' });
  const of = (t) => r.sections.find((s) => s.type === t)
  Object.assign(of('education').entries[0], { org: '青葉大学', title: '経済学部', start: 'Apr 2014', end: 'Mar 2018' }); return 'rirekisho'`)
save('rirekisho', ja)
const flat = ja.text.replace(/\s/g, '')
for (const w of ['履歴書', '山田花子', 'やまだはなこ', '1995年4月12日生', '青葉大学経済学部入学', '青葉大学卒業', 'LarkfieldSoftware', '入社', '現在に至る', '以上', '特になし']) ok('Japanese form has ' + w, flat.includes(w), flat.slice(0, 900))
ok('Japanese form is not marked down for its layout', !ja.issues.some((i) => ['layout', 'photo', 'length'].includes(i)), ja.issues.join())
const cv = await pdf(`r.sections.push(m.newSection('publications', { entries: [m.newEntry({ title: 'Okafor, M. (2021). Queues. Example Review, 8(1), 10–22.' })] })); return 'academic'`)
save('academic', cv)
ok('academic CV keeps citations and allows length', cv.text.includes('Okafor, M. (2021). Queues.') && !cv.issues.includes('length'), cv.issues.join())

// ---------- other scripts
const ar = await pdf(`Object.assign(r.basics, { name: 'ليلى حداد', title: 'مديرة عمليات' }); r.sections = [m.newSection('summary', { title: 'الملخص', text: 'مديرة عمليات بخبرة تسع سنوات في شركات البرمجيات والخدمات اللوجستية في المنطقة العربية.' }), m.newSection('experience', { title: 'الخبرة', entries: [m.newEntry({ title: 'مديرة عمليات', org: 'شركة النور', start: '2019', end: '2024', bullets: ['قادت فريقا من اثني عشر شخصا في ثلاث مدن'] })] })]; return 'modern'`)
save('arabic', ar)
const th = await pdf(`Object.assign(r.basics, { name: 'สมชาย ใจดี', title: 'ผู้จัดการร้าน' }); r.sections[0].text = 'ผู้จัดการร้านที่มีประสบการณ์แปดปีในการดูแลทีมงานและลูกค้า மேலாளர் அனுபவம்'; return 'modern'`)
save('thai-tamil', th)
for (const [n, x] of [['Arabic', ar], ['Thai and Tamil', th]]) ok(n + ' PDF draws on one page', x.pages === 1 && x.text.length > 80, x.text.slice(0, 200))

// ---------- Bengali menus
const bn = await openApp(browser)
await bn.evaluate(() => { const { setItem } = Storage.prototype; void setItem })
await bn.getByRole('button', { name: 'বাংলা' }).click()
await bn.waitForFunction(() => document.documentElement.lang === 'bn' && document.querySelector('h1'))
await shot(bn, 'bn-home')
// Whatever is still in English, apart from names and the example sheet.
const left = () => bn.evaluate(() => {
  const out = new Set(), skip = '.marked, .pages, .ideas ul, .picks, select, .templates strong, mark, blockquote, pre, .brand, .spelling li, textarea, .chip'
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  while (w.nextNode()) { const n = w.currentNode, t = n.data.trim(); if (/[A-Za-z]{3}/.test(t) && !/[ঀ-৿]/.test(t) && n.parentElement.checkVisibility() && !n.parentElement.closest(skip + ', script, style')) out.add(t) }
  for (const e of document.querySelectorAll('[aria-label],[placeholder]')) for (const a of ['aria-label', 'placeholder']) { const t = e.getAttribute(a); if (t && /[A-Za-z]{3}/.test(t) && !/[ঀ-৿]/.test(t) && !e.closest('.marked')) out.add(a + ': ' + t) }
  return [...out]
})
const english = new Set(await left())
await bn.getByRole('button', { name: 'রেজুমে বানাতে সাহায্য করুন' }).click()
for (let i = 0; i < 5; i++) { for (const x of await left()) english.add(x); if (i < 4) await bn.getByRole('button', { name: 'পরবর্তী' }).click() }
await shot(bn, 'bn-guide')
for (let i = 0; i < 5; i++) await bn.getByRole('button', { name: 'পেছনে' }).click()
await bn.getByRole('button', { name: 'একটি নমুনা দেখুন' }).click()
await ready(bn)
for (const x of await left()) english.add(x)
for (const t of ['ডিজাইন', 'যাচাই', 'চাকরি ও চিঠি', 'লেখা']) { await bn.getByRole('tab', { name: t }).click(); await bn.waitForTimeout(400); for (const x of await left()) english.add(x); await shot(bn, 'bn-' + ['ডিজাইন', 'যাচাই', 'চাকরি ও চিঠি', 'লেখা'].indexOf(t)) }
r = await stored(bn)
ok('resume itself stays in English', r.sections.find((s) => s.type === 'experience').title === 'Experience')
console.log('Still English in the Bengali menus:', [...english])
// Every message the checker can give has a translation.
const missing = await bn.evaluate(async () => {
  const [{ review }, m, { t }] = await Promise.all(['/src/review/index.ts', '/src/model.ts', '/src/i18n/index.ts'].map((u) => import(u)))
  const e = m.newEntry({ title: 'Clerk', org: 'X', start: '03/2018', end: '12/2016', bullets: ['responsible for managing the the recieve desk  , and excel', 'I did things', 'My my own work on things here', 'Was part of a team player thing'] })
  const a = m.blankResume(), b = m.sampleResume(), c = m.sampleResume()
  Object.assign(b.basics, { name: 'maria lopez', email: 'bad', photo: 'x', phone: '', location: '', title: '' })
  b.design.template = 'duo'; b.design.size = 8.5
  b.sections = [m.newSection('summary', { text: Array(100).fill('word 🚀').join(' ') }), m.newSection('experience', { title: 'My journey', entries: [e, m.newEntry({ title: 'Old', bullets: [] }), m.newEntry({ title: 'P', org: 'Q', start: 'soon', bullets: Array.from({ length: 9 }, (_, i) => 'Managed a number of [things] javascript for teams.' + ' and more words here'.repeat(i === 1 ? 12 : 1)) })] }), m.newSection('skills', { groups: [m.newGroup('', ['Excel', 'excel'])] })]
  c.sections.find((s) => s.type === 'experience').entries.reverse()
  const bad = new Set()
  for (const [r, p] of [[a, 1], [b, 4], [c, 3]]) for (const i of review(r, p).issues) for (const s of [i.title, i.detail, i.fixLabel]) if (s && t(s) === s) bad.add(s)
  return [...bad]
})
ok('checker messages are translated', !missing.length, missing.join('\n'))
await bn.getByRole('link', { name: 'সব রেজুমে' }).click()
await bn.getByRole('button', { name: 'English' }).click()
await bn.getByRole('heading', { name: 'Build a resume that gets read' }).waitFor()
const small = await openApp(browser, { viewport: { width: 375, height: 740 } })
const wide = () => small.evaluate(() => document.documentElement.scrollWidth - innerWidth)
await small.getByRole('button', { name: 'Help me make one' }).click()
ok('guide fits a phone', (await wide()) <= 0); await shot(small, 'guide-phone')

// ---------- information pages
const info = await browser.newPage()
for (const s of ['ats-resume-checker', 'pdf-resume-to-word', 'resume-with-no-experience', 'cover-letter', 'privacy']) {
  await info.goto((await url()) + s + '/')
  ok('page ' + s, (await info.locator('h1').count()) === 1 && (await info.locator('link[rel=canonical]').getAttribute('href')).endsWith(s + '/'))
  for (const h of await info.locator('header a, main a, footer a').evaluateAll((a) => a.map((x) => x.href).filter((x) => x.startsWith(location.origin)))) ok(`link ${h} on ${s}`, (await info.request.get(h)).ok())
}
await shot(info, 'privacy')
for (const [n, p] of [['main', page], ['Bengali', bn], ['phone', small]]) ok(`no errors (${n})`, !p.errors.length, p.errors.join('\n').slice(0, 600))
await finish(browser)
