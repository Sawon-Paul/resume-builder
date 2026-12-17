import { Font } from '@react-pdf/renderer'

const files = import.meta.glob([
  '/node_modules/@fontsource/{inter,source-sans-3,lato,ibm-plex-sans,source-serif-4,eb-garamond}/files/*-{latin,latin-ext,cyrillic,greek,vietnamese}-{400,700}-normal.woff',
  '/node_modules/@fontsource/{inter,source-sans-3,lato,ibm-plex-sans,source-serif-4,eb-garamond}/files/*-{latin,latin-ext}-400-italic.woff',
  '/node_modules/@fontsource/noto-sans-{bengali,devanagari}/files/*-{bengali,devanagari}-{400,700}-normal.woff',
], { query: '?url', import: 'default', eager: true }) as Record<string, string>

export const FONTS: Record<string, { slug: string; css: string; docx: string }> = {
  Inter: { slug: 'inter', css: 'Inter', docx: 'Calibri' },
  'Source Sans 3': { slug: 'source-sans-3', css: 'Source Sans 3', docx: 'Calibri' },
  Lato: { slug: 'lato', css: 'Lato', docx: 'Calibri' },
  'IBM Plex Sans': { slug: 'ibm-plex-sans', css: 'IBM Plex Sans', docx: 'Arial' },
  'Source Serif 4': { slug: 'source-serif-4', css: 'Source Serif 4', docx: 'Cambria' },
  'EB Garamond': { slug: 'eb-garamond', css: 'EB Garamond', docx: 'Garamond' },
}
const url = (slug: string, sub: string, w: number, style = 'normal') => files[`/node_modules/@fontsource/${slug}/files/${slug}-${sub}-${w}-${style}.woff`]

const SCRIPTS: [string, RegExp][] = [
  ['latin-ext', /[Ā-ʺḀ-ẟⱠ-Ɀ]/],
  ['vietnamese', /[ĂăĐđƠơƯừ-̣̉Ạ-ỹ]/],
  ['cyrillic', /[Ѐ-ӿ]/],
  ['greek', /[Ͱ-Ͽ]/],
]
const OTHER: [string, RegExp][] = [
  ['bengali', /[ঀ-৿]/],
  ['devanagari', /[ऀ-ॿ]/],
  ['jp', /[぀-ヿ]/],
  ['kr', /[가-힯ᄀ-ᇿ]/],
  ['sc', /[一-鿿　-〿＀-￯]/],
]
/** Scripts no bundled font can draw. The editor warns about these. */
export const UNSUPPORTED = /[֐-ࣿ฀-๿஀-௿ఀ-෿਀-୿ក-៿က-႟ﭐ-﷿]/

const done = new Set<string>()
function register(family: string, f: () => { src: string; fontWeight: number; fontStyle?: 'normal' | 'italic' }[]) {
  if (done.has(family)) return
  Font.register({ family, fonts: f() })
  done.add(family)
}
// Splitting words with hyphens breaks keyword matching, so never do it. CJK may break anywhere.
Font.registerHyphenationCallback((w) => (/[぀-ヿ一-鿿]/.test(w) ? [...w].flatMap((c, i, a) => (i < a.length - 1 ? [c, ''] : [c])) : [w]))

/** Register only the font files this text needs and return the fallback list. */
export function fontStack(font: string, text: string): string[] {
  const { slug } = FONTS[font] ?? FONTS.Inter
  const stack = [slug]
  register(slug, () => [
    { src: url(slug, 'latin', 400), fontWeight: 400 },
    { src: url(slug, 'latin', 700), fontWeight: 700 },
    { src: url(slug, 'latin', 400, 'italic'), fontWeight: 400, fontStyle: 'italic' },
  ])
  for (const [sub, re] of SCRIPTS) {
    if (!re.test(text)) continue
    // Not every family covers every script; Inter covers them all.
    const s = url(slug, sub, 400) ? slug : 'inter'
    const it = url(s, sub, 400, 'italic') ?? url(s, sub, 400)
    register(`${s}-${sub}`, () => [{ src: url(s, sub, 400), fontWeight: 400 }, { src: url(s, sub, 700), fontWeight: 700 }, { src: it, fontWeight: 400, fontStyle: 'italic' }])
    stack.push(`${s}-${sub}`)
  }
  const cjk = OTHER.filter(([, re]) => re.test(text)).map(([k]) => k)
  for (const k of cjk) {
    if (k === 'sc' && cjk.includes('jp')) continue // Japanese text uses Japanese forms of shared characters
    const file = (w: number) => (k === 'bengali' || k === 'devanagari' ? url(`noto-sans-${k}`, k, w) : `${import.meta.env.BASE_URL}fonts/noto-sans-${k}-${w}.woff`)
    register('noto-' + k, () => [{ src: file(400), fontWeight: 400 }, { src: file(700), fontWeight: 700 }, { src: file(400), fontWeight: 400, fontStyle: 'italic' }])
    stack.push('noto-' + k)
  }
  return stack
}
