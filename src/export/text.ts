import { dateRange, fullUrl, prettyUrl, visible, type Entry, type Resume } from '../model'

export const contactBits = (r: Resume) => [r.basics.email, r.basics.phone, r.basics.location, ...r.basics.links.map(prettyUrl)].filter(Boolean)
export const subline = (e: Entry) => [e.org, e.location].filter(Boolean).join(', ')

export function toText(raw: Resume): string {
  const r = visible(raw), out: string[] = []
  out.push(r.basics.name, r.basics.title, contactBits(r).join(' | '))
  for (const s of r.sections) {
    out.push('', s.title.toUpperCase())
    if (s.text) out.push(s.text)
    s.entries.forEach((e, i) => {
      if (i) out.push('')
      out.push([e.title, subline(e), dateRange(e)].filter(Boolean).join(' | '))
      if (e.url) out.push(prettyUrl(e.url))
      out.push(...e.bullets.map((b) => '- ' + b))
    })
    for (const g of s.groups) out.push((g.name ? g.name + ': ' : '') + g.tags.join(', '))
  }
  return out.filter((x, i) => x || (i > 2 && out[i - 1] !== '')).join('\r\n') + '\r\n'
}

export function toMarkdown(raw: Resume): string {
  const r = visible(raw), out: string[] = []
  const esc = (t: string) => t.replace(/([\\`*_[\]<>])/g, '\\$1')
  if (r.basics.name) out.push('# ' + esc(r.basics.name), '')
  if (r.basics.title) out.push(esc(r.basics.title), '')
  const c = [r.basics.email, r.basics.phone, r.basics.location].filter(Boolean).map(esc).concat(r.basics.links.map((u) => `[${prettyUrl(u)}](${fullUrl(u)})`))
  if (c.length) out.push(c.join(' | '), '')
  for (const s of r.sections) {
    out.push('## ' + esc(s.title), '')
    if (s.text) out.push(esc(s.text).replace(/\n/g, '\n\n'), '')
    for (const e of s.entries) {
      const head = [e.title, subline(e), dateRange(e)].filter(Boolean).map(esc).join(' | ')
      if (head) out.push('### ' + head, '')
      if (e.url) out.push(`[${prettyUrl(e.url)}](${fullUrl(e.url)})`, '')
      if (e.bullets.length) out.push(...e.bullets.map((b) => '- ' + esc(b)), '')
    }
    for (const g of s.groups) out.push((g.name ? `**${esc(g.name)}:** ` : '') + g.tags.map(esc).join(', '), '')
  }
  return out.join('\n').trim() + '\n'
}

const h = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const safeHref = (u: string) => h(fullUrl(u))

export function toHtml(raw: Resume): string {
  const r = visible(raw), b = r.basics, d = r.design
  const c = [b.email && `<a href="mailto:${h(b.email)}">${h(b.email)}</a>`, h(b.phone), h(b.location), ...b.links.map((u) => `<a href="${safeHref(u)}">${h(prettyUrl(u))}</a>`)].filter(Boolean)
  const sec = r.sections.map((s) => `<section>
<h2>${h(s.title)}</h2>
${s.text ? s.text.split(/\n+/).map((p) => `<p>${h(p)}</p>`).join('\n') : ''}${s.entries.map((e) => `<article>
<h3>${h(e.title || subline(e))}</h3>
${e.title && subline(e) ? `<p class="sub">${h(subline(e))}</p>\n` : ''}${dateRange(e) ? `<p class="date">${h(dateRange(e))}</p>\n` : ''}${e.url ? `<p><a href="${safeHref(e.url)}">${h(prettyUrl(e.url))}</a></p>\n` : ''}${e.bullets.length ? `<ul>\n${e.bullets.map((x) => `<li>${h(x)}</li>`).join('\n')}\n</ul>\n` : ''}</article>`).join('\n')}${s.groups.map((g) => `<p>${g.name ? `<strong>${h(g.name)}:</strong> ` : ''}${h(g.tags.join(', '))}</p>`).join('\n')}
</section>`).join('\n')
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${h(b.name || 'Resume')}</title>
<style>
body{max-width:46rem;margin:2.5rem auto;padding:0 1.25rem;font:16px/1.5 system-ui,sans-serif;color:#1b1f23;background:#fff}
h1{margin:0;font-size:2rem;color:${d.accent}}h2{margin:1.8rem 0 .6rem;font-size:1.15rem;color:${d.accent};border-bottom:1px solid ${d.accent}}
h3{margin:0;font-size:1rem}p{margin:.2rem 0}ul{margin:.3rem 0 0;padding-left:1.2rem}article+article{margin-top:1rem}
.sub{font-style:italic}.date{color:#50575e}a{color:inherit}.photo{float:right;width:6rem;height:6rem;object-fit:cover;border-radius:6px}
</style>
</head>
<body>
<header>
${b.photo && b.showPhoto ? `<img class="photo" alt="" src="${b.photo}">\n` : ''}<h1>${h(b.name)}</h1>
${b.title ? `<p>${h(b.title)}</p>\n` : ''}<p>${c.join(' | ')}</p>
</header>
${sec}
</body>
</html>
`
}

export function toRtf(raw: Resume): string {
  const r = visible(raw)
  const x = (t: string) => [...t].flatMap((ch) => {
    if (/[\\{}]/.test(ch)) return ['\\' + ch]
    if (ch === '\n') return ['\\line ']
    if (ch < '\x80') return [ch]
    return ch.split('').map((u) => { const n = u.charCodeAt(0); return `\\u${n > 32767 ? n - 65536 : n}?` })
  }).join('')
  const p = (t: string, fmt = '', pard = '') => `\\pard${pard}\\sa40 {${fmt} ${t}}\\par\n`
  const sz = (k: number) => '\\fs' + Math.round(r.design.size * k * 2)
  const [cr, cg, cb] = [1, 3, 5].map((i) => parseInt(r.design.accent.slice(i, i + 2), 16))
  let o = `{\\rtf1\\ansi\\ansicpg1252\\deff0{\\fonttbl{\\f0 Calibri;}}{\\colortbl;\\red${cr}\\green${cg}\\blue${cb};}\n\\margl1000\\margr1000\\margt900\\margb900\n`
  if (r.basics.name) o += p(x(r.basics.name), '\\b\\cf1' + sz(2.2))
  if (r.basics.title) o += p(x(r.basics.title), sz(1.2))
  o += p(x(contactBits(r).join(' | ')), sz(0.95))
  for (const s of r.sections) {
    o += p(x(s.title), '\\b\\cf1' + sz(1.2), '\\sb240\\keepn')
    if (s.text) o += p(x(s.text), sz(1))
    for (const e of s.entries) {
      const a = e.title || subline(e)
      if (a || dateRange(e)) o += p(x(a) + (dateRange(e) ? `\\tab\\b0 ${x(dateRange(e))}` : ''), '\\b' + sz(1), '\\sb100\\keepn\\tqr\\tx9800')
      if (e.title && subline(e)) o += p(x(subline(e)), '\\i' + sz(1))
      if (e.url) o += p(x(prettyUrl(e.url)), sz(1))
      for (const b of e.bullets) o += `\\pard\\fi-260\\li260\\sa40 {${sz(1)} \\bullet\\tab ${x(b)}}\\par\n`
    }
    for (const g of s.groups) o += p((g.name ? `{\\b ${x(g.name)}: }` : '') + x(g.tags.join(', ')), sz(1))
  }
  return o + '}'
}

export function toJsonResume(raw: Resume) {
  const r = visible(raw)
  const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const iso = (d: string) => { const m = /^(\w{3}) (\d{4})$/.exec(d); return m && M.includes(m[1]) ? `${m[2]}-${String(M.indexOf(m[1]) + 1).padStart(2, '0')}` : /^\d{4}$/.test(d) ? d : undefined }
  const es = (t: string) => r.sections.filter((s) => s.type === t).flatMap((s) => s.entries)
  const gs = (t: string) => r.sections.filter((s) => s.type === t).flatMap((s) => s.groups)
  const span = (e: Entry) => ({ startDate: iso(e.start), endDate: iso(e.end), url: e.url || undefined })
  return {
    $schema: 'https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json',
    basics: { name: r.basics.name, label: r.basics.title, email: r.basics.email, phone: r.basics.phone, summary: r.sections.find((s) => s.type === 'summary')?.text, location: r.basics.location ? { city: r.basics.location } : undefined, profiles: r.basics.links.map((u) => ({ network: prettyUrl(u).split(/[./]/)[0], url: fullUrl(u) })) },
    work: es('experience').map((e) => ({ name: e.org, position: e.title, location: e.location || undefined, ...span(e), highlights: e.bullets })),
    volunteer: es('volunteering').map((e) => ({ organization: e.org, position: e.title, ...span(e), highlights: e.bullets })),
    education: es('education').map((e) => ({ institution: e.org, area: e.title, ...span(e), courses: e.bullets })),
    awards: es('awards').map((e) => ({ title: e.title, awarder: e.org, date: iso(e.end), summary: e.bullets.join(' ') || undefined })),
    certificates: es('certifications').map((e) => ({ name: e.title, issuer: e.org, date: iso(e.end), url: e.url || undefined })),
    publications: es('publications').map((e) => ({ name: e.title, publisher: e.org, releaseDate: iso(e.end), url: e.url || undefined })),
    skills: gs('skills').map((g) => ({ name: g.name || 'Skills', keywords: g.tags })),
    languages: gs('languages').flatMap((g) => g.tags).map((t) => { const m = /^(.*?)\s*\((.*)\)$/.exec(t); return m ? { language: m[1], fluency: m[2] } : { language: t } }),
    interests: gs('interests').flatMap((g) => g.tags).map((name) => ({ name })),
    references: es('references').map((e) => ({ name: e.title, reference: e.bullets.join(' ') })),
    projects: es('projects').map((e) => ({ name: e.title, entity: e.org || undefined, ...span(e), highlights: e.bullets })),
  }
}
