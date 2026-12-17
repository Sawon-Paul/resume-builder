import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { CATALOG, newEntry, newGroup, newSection, type Basics, type Entry, type Resume, type Section, type SectionType } from '../model'
import { splitTags } from '../import/parse'
import { draftSummary } from '../review'
import { jobFor } from '../review/ideas'
import { templateOf } from '../pdf/templates'
import { Icon } from './Icon'
import type { Target } from './Editor'
import type { Update } from './store'

const move = <T,>(a: T[], i: number, by: number): T[] => {
  const j = i + by
  if (j < 0 || j >= a.length) return a
  const b = [...a]
  ;[b[i], b[j]] = [b[j], b[i]]
  return b
}

function Field({ label, value, onChange, ...rest }: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; autoComplete?: string }) {
  return <label className="field"><span>{label}</span><input {...rest} value={value} onChange={(e) => onChange(e.target.value)} /></label>
}

const splitLinks = (t: string) => t.split(/[\n,]/).map((x) => x.trim()).filter(Boolean)

/** A text box that keeps exactly what you type while storing a tidy list. */
function ListField({ label, value, onChange, hint, split, join }: { label: string; value: string[]; onChange: (v: string[]) => void; hint: string; split: (s: string) => string[]; join: string }) {
  const id = useId()
  const outside = value.join(join)
  const [text, setText] = useState(outside)
  useEffect(() => { setText((t) => (split(t).join(join) === outside ? t : outside)) }, [outside, split, join])
  return (
    <div className="field">
      <label className="field"><span>{label}</span><textarea rows={2} value={text} aria-describedby={id} onChange={(e) => { setText(e.target.value); onChange(split(e.target.value)) }} /></label>
      <small id={id}>{hint}</small>
    </div>
  )
}

function Tools({ what, i, n, onMove, onDelete, children }: { what: string; i: number; n: number; onMove: (by: number) => void; onDelete: () => void; children?: ReactNode }) {
  return (
    <div className="tools">
      {children}
      <button className="icon" disabled={i === 0} onClick={() => onMove(-1)} aria-label={`Move ${what} up`} title="Move up"><Icon n="up" /></button>
      <button className="icon" disabled={i === n - 1} onClick={() => onMove(1)} aria-label={`Move ${what} down`} title="Move down"><Icon n="down" /></button>
      <button className="icon" onClick={onDelete} aria-label={`Delete ${what}`} title="Delete (undo with Ctrl+Z)"><Icon n="trash" /></button>
    </div>
  )
}

export function Content({ resume, update, target }: { resume: Resume; update: Update; target: Target | null }) {
  const [open, setOpen] = useState(target?.at ?? 'basics')
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!target) return
    setOpen(target.at)
    const t = setTimeout(() => {
      const find = (id: string) => root.current?.querySelector<HTMLElement>(`[data-id="${id}"]`)
      const el = (target.entry && find(target.entry)) || find(target.at)
      el?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
      el?.querySelector<HTMLElement>('input:not([type=file]),textarea')?.focus({ preventScroll: true })
    }, 60)
    return () => clearTimeout(t)
  }, [target])

  const edit: Edit = (id, f, typing) => update((r) => ({ ...r, sections: r.sections.map((s) => (s.id === id ? f(s) : s)) }), typing)
  const used = new Set(resume.sections.map((s) => s.type))
  const add = (type: SectionType) => {
    const { kind } = CATALOG[type]
    const s = newSection(type, kind === 'entries' ? { entries: [newEntry()] } : kind === 'tags' ? { groups: [newGroup()] } : {})
    update((r) => ({ ...r, sections: [...r.sections, s] }))
    setOpen(s.id)
  }

  return (
    <div ref={root}>
      <Box id="basics" title="Your details" open={open === 'basics'} onToggle={() => setOpen(open === 'basics' ? '' : 'basics')}>
        <BasicsForm b={resume.basics} form={templateOf(resume.design.template).form === 'ja'} set={(p, k) => update((r) => ({ ...r, basics: { ...r.basics, ...p } }), k)} />
      </Box>
      {resume.sections.map((s, i) => {
        const title = s.title || CATALOG[s.type].title
        return (
          <Box key={s.id} id={s.id} title={title} muted={s.hidden} open={open === s.id} onToggle={() => setOpen(open === s.id ? '' : s.id)}
            tools={
              <Tools what={title} i={i} n={resume.sections.length} onMove={(by) => update((r) => ({ ...r, sections: move(r.sections, i, by) }))} onDelete={() => update((r) => ({ ...r, sections: r.sections.filter((x) => x.id !== s.id) }))}>
                <button className="icon" onClick={() => edit(s.id, (x) => ({ ...x, hidden: !x.hidden }))} aria-label={`${s.hidden ? 'Show' : 'Hide'} ${title}`} title={s.hidden ? 'Hidden. Click to show' : 'Hide from resume'}><Icon n={s.hidden ? 'eyeoff' : 'eye'} /></button>
              </Tools>
            }>
            <Field label="Heading" value={s.title} onChange={(v) => edit(s.id, (x) => ({ ...x, title: v }), 'title' + s.id)} />
            {s.kind === 'text' ? <TextForm s={s} resume={resume} edit={edit} /> : s.kind === 'tags' ? <TagsForm s={s} edit={edit} /> : <EntriesForm s={s} edit={edit} />}
          </Box>
        )
      })}
      <div className="addsec">
        <h3>Add a section</h3>
        <div className="row">
          {(Object.keys(CATALOG) as SectionType[]).filter((t) => t === 'custom' || !used.has(t)).map((t) => (
            <button key={t} className="chip" onClick={() => add(t)}><Icon n="plus" s={14} />{t === 'custom' ? 'Something else' : CATALOG[t].title}</button>
          ))}
        </div>
      </div>
    </div>
  )
}

function Box({ id, title, open, onToggle, tools, muted, children }: { id: string; title: string; open: boolean; onToggle: () => void; tools?: ReactNode; muted?: boolean; children: ReactNode }) {
  return (
    <section className={'box' + (open ? ' open' : '') + (muted ? ' muted' : '')} data-id={id}>
      <div className="boxhead">
        <h2><button aria-expanded={open} onClick={onToggle}><Icon n="chev" /><span>{title}</span></button></h2>
        {tools}
      </div>
      {open ? <div className="boxbody">{children}</div> : null}
    </section>
  )
}

function BasicsForm({ b, form, set }: { b: Basics; form: boolean; set: (p: Partial<Basics>, key?: string) => void }) {
  const [err, setErr] = useState('')
  const photo = async (f?: File) => {
    if (!f) return
    try {
      // Crop to a square and shrink: a phone photo would make the file huge.
      const img = await createImageBitmap(f), c = document.createElement('canvas'), m = Math.min(img.width, img.height)
      c.width = c.height = 420
      const x = c.getContext('2d')!
      x.fillStyle = '#fff'
      x.fillRect(0, 0, 420, 420)
      x.drawImage(img, (img.width - m) / 2, (img.height - m) / 3, m, m, 0, 0, 420, 420)
      set({ photo: c.toDataURL('image/jpeg', 0.88), showPhoto: true })
      setErr('')
    } catch { setErr('That picture could not be opened. Use a JPG or PNG.') }
  }
  return (
    <>
      <div className="grid">
        <Field label="Full name" value={b.name} onChange={(name) => set({ name }, 'b-name')} autoComplete="name" />
        <Field label="Headline" value={b.title} onChange={(title) => set({ title }, 'b-title')} placeholder="The job you want" />
        <Field label="Email" type="email" value={b.email} onChange={(email) => set({ email }, 'b-email')} autoComplete="email" />
        <Field label="Phone" type="tel" value={b.phone} onChange={(phone) => set({ phone }, 'b-phone')} autoComplete="tel" />
        <Field label="City and country" value={b.location} onChange={(location) => set({ location }, 'b-loc')} />
        {form ? (
          <>
            <Field label="Name reading (ふりがな)" value={b.furigana} onChange={(furigana) => set({ furigana }, 'b-furi')} />
            <Field label="Date of birth" type="date" value={b.birth} onChange={(birth) => set({ birth }, 'b-birth')} />
            <Field label="Requests to the employer (本人希望)" value={b.wishes} placeholder="貴社の規定に従います。" onChange={(wishes) => set({ wishes }, 'b-wish')} />
          </>
        ) : null}
      </div>
      <ListField label="Links" value={b.links} onChange={(links) => set({ links }, 'b-links')} split={splitLinks} join={'\n'} hint="One per line: LinkedIn, portfolio, GitHub" />
      <div className="photo">
        {b.photo ? <img src={b.photo} alt="Your photo" width="64" height="64" /> : null}
        <label className="btn">{b.photo ? 'Change photo' : 'Add a photo'}<input type="file" accept="image/*" className="sr" onChange={(e) => { photo(e.target.files?.[0]); e.target.value = '' }} /></label>
        {b.photo ? (
          <>
            <label className="check"><input type="checkbox" checked={b.showPhoto} onChange={(e) => set({ showPhoto: e.target.checked })} />Show it</label>
            <button className="btn" onClick={() => set({ photo: '' })}>Remove</button>
          </>
        ) : <small>Optional. Leave it out for the US, UK and Canada.</small>}
      </div>
      {err ? <p className="error" role="alert">{err}</p> : null}
    </>
  )
}

type Edit = (id: string, f: (s: Section) => Section, typing?: string) => void

function TextForm({ s, resume, edit }: { s: Section; resume: Resume; edit: Edit }) {
  const draft = s.type === 'summary' ? draftSummary(resume) : null
  return (
    <>
      <label className="field"><span>Text</span>
        <textarea rows={5} value={s.text} onChange={(e) => edit(s.id, (x) => ({ ...x, text: e.target.value }), 'text' + s.id)} />
        <small>Two or three sentences: who you are, what you’re good at, your best result.</small>
      </label>
      {draft && draft !== s.text ? <button className="btn" onClick={() => edit(s.id, (x) => ({ ...x, text: draft }))}>{s.text.trim() ? 'Replace with a draft from my details' : 'Write a draft from my details'}</button> : null}
    </>
  )
}

function TagsForm({ s, edit }: { s: Section; edit: Edit }) {
  const groups = (f: (g: Section['groups']) => Section['groups'], k?: string) => edit(s.id, (x) => ({ ...x, groups: f(x.groups) }), k)
  return (
    <>
      {s.groups.map((g, i) => (
        <div className="card" key={g.id}>
          {s.groups.length > 1 ? <div className="cardhead"><strong>{g.name || `Group ${i + 1}`}</strong><Tools what={g.name || `group ${i + 1}`} i={i} n={s.groups.length} onMove={(by) => groups((a) => move(a, i, by))} onDelete={() => groups((a) => a.filter((x) => x.id !== g.id))} /></div> : null}
          {s.type === 'skills' || g.name ? <Field label="Group name (optional)" value={g.name} placeholder="For example: Tools" onChange={(name) => groups((a) => a.map((x) => (x.id === g.id ? { ...x, name } : x)), 'gn' + g.id)} /> : null}
          <ListField label={CATALOG[s.type].title} value={g.tags} split={splitTags} join=", " hint="Separate with commas" onChange={(tags) => groups((a) => a.map((x) => (x.id === g.id ? { ...x, tags } : x)), 'gt' + g.id)} />
        </div>
      ))}
      {s.type === 'skills' || !s.groups.length ? <button className="btn" onClick={() => groups((a) => [...a, newGroup()])}><Icon n="plus" s={16} />Add a group</button> : null}
    </>
  )
}

function EntriesForm({ s, edit }: { s: Section; edit: Edit }) {
  const c = CATALOG[s.type]
  const job = s.type === 'experience'
  const all = (f: (e: Entry[]) => Entry[], k?: string) => edit(s.id, (x) => ({ ...x, entries: f(x.entries) }), k)
  return (
    <>
      {s.entries.map((e, i) => {
        const set = (p: Partial<Entry>, k?: string) => all((a) => a.map((x) => (x.id === e.id ? { ...x, ...p } : x)), k && k + e.id)
        return (
          <div className="card" key={e.id} data-id={e.id}>
            <div className="cardhead"><strong>{e.title || e.org || 'New entry'}</strong><Tools what={e.title || 'entry'} i={i} n={s.entries.length} onMove={(by) => all((a) => move(a, i, by))} onDelete={() => all((a) => a.filter((x) => x.id !== e.id))} /></div>
            <div className="grid">
              <Field label={c.titleLabel} value={e.title} onChange={(title) => set({ title }, 't')} />
              <Field label={c.orgLabel} value={e.org} onChange={(org) => set({ org }, 'o')} />
              {s.type === 'references' ? null : (
                <>
                  <Field label="Start" value={e.start} placeholder="Mar 2021" onChange={(start) => set({ start }, 's')} />
                  <Field label="End" value={e.end} placeholder={job ? 'Present' : 'Jun 2024'} onChange={(end) => set({ end }, 'e')} />
                  {job || s.type === 'volunteering' ? <label className="check"><input type="checkbox" checked={/^present$/i.test(e.end)} onChange={(x) => set({ end: x.target.checked ? 'Present' : '' })} />I do this now</label> : null}
                </>
              )}
              <Field label="Place" value={e.location} placeholder="City, Country" onChange={(location) => set({ location }, 'l')} />
              <Field label="Link" value={e.url} onChange={(url) => set({ url }, 'u')} />
            </div>
            <Bullets e={e} set={set} />
          </div>
        )
      })}
      <button className="btn" onClick={() => all((a) => (job ? [newEntry({ bullets: [''] }), ...a] : [...a, newEntry()]))}><Icon n="plus" s={16} />{job ? 'Add a job' : 'Add another'}</button>
    </>
  )
}

function Bullets({ e, set }: { e: Entry; set: (p: Partial<Entry>, k?: string) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const focus = (i: number, end = true) => requestAnimationFrame(() => {
    const t = box.current?.querySelectorAll('textarea')[i]
    const at = end ? t?.value.length ?? 0 : 0
    t?.focus()
    t?.setSelectionRange(at, at)
  })
  const splice = (i: number, n: number, ...x: string[]) => { const b = [...e.bullets]; b.splice(i, n, ...x); return b }
  const key = (i: number) => (ev: KeyboardEvent<HTMLTextAreaElement>) => {
    const t = ev.currentTarget
    if (ev.key === 'Enter' && !ev.nativeEvent.isComposing) {
      ev.preventDefault()
      set({ bullets: splice(i, 1, t.value.slice(0, t.selectionStart).trimEnd(), t.value.slice(t.selectionEnd).trimStart()) })
      focus(i + 1, false)
    } else if (ev.key === 'Backspace' && !t.value) {
      ev.preventDefault()
      set({ bullets: splice(i, 1) })
      focus(Math.max(0, i - 1))
    }
  }
  const ideas = jobFor(e.title)?.lines.filter((l) => !e.bullets.includes(l)) ?? []
  return (
    <div className="bullets" ref={box}>
      <span className="lab">Bullet points</span>
      {e.bullets.map((b, i) => (
        <div key={i} className="bullet">
          <textarea rows={2} aria-label={`Bullet point ${i + 1}`} value={b} placeholder="What you did, and what came of it" onKeyDown={key(i)}
            onPaste={(ev) => {
              const lines = ev.clipboardData.getData('text').split(/\r?\n/).map((x) => x.replace(/^\s*[•●▪*–-]\s*/, '').trim()).filter(Boolean)
              if (lines.length < 2) return
              ev.preventDefault()
              set({ bullets: splice(i, 1, ...(b ? [b] : []), ...lines) })
            }}
            onChange={(ev) => set({ bullets: splice(i, 1, ev.target.value.replace(/\n/g, ' ')) }, 'b' + i)} />
          <Tools what={`bullet point ${i + 1}`} i={i} n={e.bullets.length} onMove={(by) => set({ bullets: move(e.bullets, i, by) })} onDelete={() => set({ bullets: splice(i, 1) })} />
        </div>
      ))}
      <button className="link" onClick={() => { set({ bullets: [...e.bullets, ''] }); focus(e.bullets.length) }}><Icon n="plus" s={14} />Add a bullet point</button>
      {ideas.length ? (
        <details className="ideas"><summary>Ideas for this job</summary>
          <p className="soft">Add only what’s true, then replace the [blanks].</p>
          <ul>{ideas.map((l) => <li key={l}><button className="chip" onClick={() => set({ bullets: [...e.bullets.filter(Boolean), l] })}><Icon n="plus" s={14} />{l}</button></li>)}</ul>
        </details>
      ) : null}
    </div>
  )
}
