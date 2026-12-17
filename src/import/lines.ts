/** A problem with the person's file, worded for them. Anything else thrown is our bug. */
export class ReadError extends Error {}

/** Every file reader produces this: logical lines of text with just enough styling to find the structure. */
export interface Line {
  text: string
  bold: boolean
  /** font size in points (relative is fine) */
  size: number
  bullet: boolean
  /** the file itself says this is a heading */
  heading: boolean
}
export interface Source { lines: Line[]; links: string[]; photo?: string; scanned?: boolean }

export const line = (text: string, p: Partial<Line> = {}): Line => ({ text, bold: false, size: 11, bullet: false, heading: false, ...p })

const GLYPH = '[•●○◦▪▫■□◾◼⬛⚫∙·‣⁃➢➤►▸▶✓✔✦❖◆◇➔→★\\uF000-\\uF0FF]'
const BULLET_RE = new RegExp(`^\\s*(?:${GLYPH}+\\s*|[-–—*+]\\s+|o\\s+(?=[A-Z]))`)

export function splitBullet(raw: string): { bullet: boolean; text: string } {
  const m = BULLET_RE.exec(raw)
  return m && raw.length > m[0].length ? { bullet: true, text: raw.slice(m[0].length) } : { bullet: false, text: raw }
}

const isGlyph = new RegExp(`^\\s*(?:${GLYPH}|[-–—*o])\\s*$`)
export const isBulletGlyph = (s: string) => isGlyph.test(s)

/** Remove icon-font characters and invisible junk; keep tabs, which mark wide gaps. */
export function clean(s: string): string {
  return s.normalize('NFC')
    .replace(/[-​-‍⁠﻿­�]/g, '')
    .replace(/[ﬀ-ﬆ]/g, (c) => c.normalize('NFKC'))
    .replace(/[  -  　]/g, ' ')
    .replace(/[\u0000-\u0008\u000B-\u001F]/g, '')
    .replace(/ *\t[\t ]*/g, '\t').replace(/ {2,}/g, ' ').trim()
}

/** "E X P E R I E N C E" → "EXPERIENCE" */
export function unspace(s: string): string {
  return /^(?:\S ){3,}\S(?:\s{2,}|\t|$)/.test(s) ? s.split(/\s{2,}|\t/).map((w) => w.replace(/ /g, '')).join(' ') : s
}

export function finish(lines: Line[]): Line[] {
  const out: Line[] = []
  for (const l of lines) {
    const b = l.bullet ? { bullet: true, text: splitBullet(l.text).text } : splitBullet(l.text)
    const text = clean(unspace(b.text))
    if (!text || /^[\s_\-–—=*|•.·]+$/.test(text)) continue
    if (/^(?:page\s*)?\d+\s*(?:(?:of|\/)\s*\d+)?$/i.test(text) && text.length < 14 && !/^(19|20)\d\d$/.test(text)) continue
    out.push({ ...l, text, bullet: b.bullet })
  }
  return out
}
