import type { Design, Resume } from '../model'
import { TEMPLATES } from '../pdf/templates'
import { FONTS } from '../pdf/fonts'
import { makeAts } from '../review'
import type { Update } from './store'

const COLORS: [string, string][] = [['#0b5d4b', 'Green'], ['#1d4e89', 'Blue'], ['#23395b', 'Navy'], ['#7a2e3a', 'Wine'], ['#8a3b12', 'Rust'], ['#5b3a86', 'Purple'], ['#37474f', 'Slate'], ['#1c1c1c', 'Black']]

export function DesignPanel({ resume, update, toast }: { resume: Resume; update: Update; toast: (s: string) => void }) {
  const d = resume.design
  const set = (p: Partial<Design>, k?: string) => update((r) => ({ ...r, design: { ...r.design, ...p } }), k)
  const range = (label: string, k: 'size' | 'spacing' | 'margin', min: number, max: number, step: number, text: string) => (
    <label className="field range"><span>{label}<output>{text}</output></span><input type="range" min={min} max={max} step={step} value={d[k]} onChange={(e) => set({ [k]: +e.target.value }, k)} /></label>
  )
  const ats = () => {
    const x = makeAts(resume)
    const same = JSON.stringify(x) === JSON.stringify(resume)
    if (!same) update(() => x)
    toast(same ? 'Already safe for hiring software.' : 'Now set up for hiring software.')
  }
  return (
    <div className="design">
      <div className="callout">
        <div><strong>Applying online?</strong><p>One column, standard headings, no photo, clear dates.</p></div>
        <button className="btn primary" onClick={ats}>Make it ATS-safe</button>
      </div>
      <h2>Template</h2>
      <ul className="templates small">
        {TEMPLATES.map((t) => (
          <li key={t.id}>
            <button aria-pressed={d.template === t.id} onClick={() => set({ template: t.id, font: t.font, accent: t.accent, size: t.size, spacing: t.spacing, margin: t.margin })}>
              <img src={`./templates/${t.id}.png`} alt="" width="420" height="594" loading="lazy" />
              <strong>{t.name}</strong><span>{t.ats ? 'ATS-safe' : 'For print and email'}</span>
            </button>
          </li>
        ))}
      </ul>
      <h2>Colour</h2>
      <div className="row swatches">
        {COLORS.map(([c, name]) => <button key={c} style={{ background: c }} aria-label={name} title={name} aria-pressed={d.accent === c} onClick={() => set({ accent: c })} />)}
        <label className="custom">Any colour<input type="color" value={d.accent} onChange={(e) => set({ accent: e.target.value }, 'accent')} /></label>
      </div>
      <h2>Text and page</h2>
      <label className="field"><span>Font</span><select value={d.font} onChange={(e) => set({ font: e.target.value })}>{Object.keys(FONTS).map((f) => <option key={f}>{f}</option>)}</select></label>
      {range('Text size', 'size', 8.5, 13, 0.5, `${d.size} pt`)}
      {range('Spacing', 'spacing', 0.6, 1.6, 0.05, `${Math.round(d.spacing * 100)}%`)}
      {range('Margins', 'margin', 28, 72, 2, `${Math.round(d.margin * 0.3528)} mm`)}
      <label className="check"><input type="checkbox" checked={!!d.oneLine} onChange={(e) => set({ oneLine: e.target.checked })} /><span>Title and company on one line</span></label>
      <label className="field"><span>Paper</span><select value={d.page} onChange={(e) => set({ page: e.target.value as Design['page'] })}><option value="A4">A4 (most countries)</option><option value="LETTER">US Letter (US, Canada)</option></select></label>
    </div>
  )
}
