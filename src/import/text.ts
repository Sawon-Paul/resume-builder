import { finish, line, type Line, type Source } from './lines'

export function readText(text: string): Source {
  return { lines: finish(text.replace(/\r\n?/g, '\n').split('\n').map((t) => line(t.replace(/ {4,}/g, '\t')))), links: [] }
}

export function readMarkdown(md: string): Source {
  const links: string[] = []
  const strip = (t: string) => t
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\(([^)\s]+)[^)]*\)/g, (_, a, u) => { links.push(u); return a })
    .replace(/(\*\*|__)(.+?)\1/g, '$2').replace(/(?<![\w*])([*_])(?=\S)(.+?)(?<=\S)\1(?![\w*])/g, '$2').replace(/`([^`]+)`/g, '$1')
    .replace(/\\([\\`*_{}[\]()#+\-.!|<>])/g, '$1')
  const lines = md.replace(/\r\n?/g, '\n').split('\n').map((raw) => {
    const h = /^(#{1,6})\s+(.*)$/.exec(raw)
    if (h) return line(strip(h[2]), { heading: h[1].length <= 2, size: 22 - h[1].length * 3, bold: true })
    return line(strip(raw), { bold: /^\s*\*\*.+\*\*\s*$/.test(raw) })
  })
  return { lines: finish(lines), links }
}

export function readHtml(html: string): Source {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  doc.querySelectorAll('script,style,noscript,template,head').forEach((e) => e.remove())
  const lines: Line[] = [], links: string[] = []
  let cur = '', bold = 0, style: Partial<Line> = {}
  const emit = () => {
    if (cur.trim()) lines.push(line(cur, { ...style, bold: style.bold || bold > cur.trim().length * 0.5 }))
    cur = ''; bold = 0
  }
  const BLOCK = /^(P|DIV|SECTION|ARTICLE|HEADER|FOOTER|MAIN|ASIDE|UL|OL|LI|TABLE|TR|H[1-6]|DL|DT|DD|BLOCKQUOTE|PRE|HR|NAV|FIGURE)$/
  const walk = (n: Node, b: boolean) => {
    for (const c of n.childNodes) {
      if (c.nodeType === 3) { const t = c.textContent!.replace(/\s+/g, ' '); cur += cur ? t : t.trimStart(); if (b) bold += t.length; continue }
      if (c.nodeType !== 1) continue
      const e = c as HTMLElement, tag = e.tagName
      if (tag === 'BR') { emit(); continue }
      const href = e.getAttribute('href')
      if (tag === 'A' && href && /^(https?:|mailto:)/.test(href)) links.push(href)
      if (BLOCK.test(tag)) {
        emit()
        const keep = style
        const h = /^H([1-6])$/.exec(tag)
        if (h) style = { heading: +h[1] <= 2, size: 24 - +h[1] * 3, bold: true }
        if (tag === 'LI') style = { bullet: true }
        walk(e, b)
        emit()
        style = keep
      } else {
        // Side-by-side boxes with no space between them in the source (title on the left, date on the right)
        const apart = /^(TD|TH)$/.test(tag) || (/^(SPAN|TIME|SMALL|DIV)$/.test(tag) && e.previousSibling?.nodeType === 1)
        if (apart && cur && !/\s$/.test(cur)) cur += '\t'
        walk(e, b || tag === 'B' || tag === 'STRONG')
      }
    }
  }
  walk(doc.body, false)
  emit()
  return { lines: finish(lines), links }
}

export function readRtf(rtf: string): Source {
  const SKIP = new Set(['fonttbl', 'colortbl', 'stylesheet', 'info', 'pict', 'listtable', 'listoverridetable', 'generator', 'themedata', 'datastore', 'footer', 'footerf', 'footerr', 'footerl', 'fldinst', 'rsidtbl', 'xmlnstbl', 'latentstyles', 'colorschememapping', 'object', 'nonshppict', 'bkmkstart', 'bkmkend'])
  const lines: Line[] = []
  const links = [...rtf.matchAll(/HYPERLINK\s+"([^"]+)"/g)].map((m) => m[1])
  const cp = +(/\\ansicpg(\d+)/.exec(rtf)?.[1] ?? 1252)
  let dec: TextDecoder
  try { dec = new TextDecoder(cp === 932 ? 'shift_jis' : cp === 936 ? 'gbk' : cp === 949 ? 'euc-kr' : 'windows-' + cp) } catch { dec = new TextDecoder('windows-1252') }
  let st = { skip: false, bold: false, size: 12, uc: 1 }
  const stack: (typeof st)[] = []
  let text = '', boldN = 0, size = 0, bullet = false, pend = 0
  let bytes: number[] = []
  const put = (s: string) => { if (st.skip) return; text += s; if (st.bold) boldN += s.length; if (s.trim()) size = Math.max(size, st.size) }
  const flushBytes = () => { if (bytes.length) { put(dec.decode(new Uint8Array(bytes))); bytes = [] } }
  const emit = () => { flushBytes(); lines.push(line(text, { bold: boldN > text.trim().length * 0.5, size: size || 12, bullet })); text = ''; boldN = 0; size = 0 }
  const re = /\\([a-z]+)(-?\d+)? ?|\\'([0-9a-f]{2})|\\([^a-z])|([{}])|[\r\n]+|([^\\{}\r\n]+)/gi
  for (let m; (m = re.exec(rtf)); ) {
    const [, word, arg, hex, sym, brace, plain] = m
    if (hex) { if (pend > 0) pend--; else if (!st.skip) bytes.push(parseInt(hex, 16)); continue }
    flushBytes()
    if (brace === '{') stack.push({ ...st })
    else if (brace === '}') st = stack.pop() ?? st
    else if (sym) { if (sym === '*') st.skip = true; else if (sym === '~') put(' '); else if (sym === '_') put('-'); else if (/[\\{}]/.test(sym)) put(sym) }
    else if (word) {
      const n = arg === undefined ? undefined : +arg
      if (SKIP.has(word)) st.skip = true
      else if (word === 'bin') re.lastIndex += n ?? 0
      else if (st.skip) continue
      else if (word === 'par' || word === 'line' || word === 'sect' || word === 'row') emit()
      else if (word === 'pard') bullet = false
      else if (word === 'ls') bullet = true
      else if (word === 'tab' || word === 'cell') put('\t')
      else if (word === 'b') st.bold = n !== 0
      else if (word === 'plain') { st.bold = false; st.size = 12 }
      else if (word === 'fs') st.size = (n ?? 24) / 2
      else if (word === 'uc') st.uc = n ?? 1
      else if (word === 'u') { put(String.fromCharCode((n ?? 0) & 0xffff)); pend = st.uc }
      else if (word === 'bullet') put('•')
      else if (word === 'endash') put('–')
      else if (word === 'emdash') put('—')
      else if (word === 'rquote') put('’')
      else if (word === 'lquote') put('‘')
      else if (word === 'ldblquote') put('“')
      else if (word === 'rdblquote') put('”')
    } else if (plain) {
      const cut = Math.min(pend, plain.length)
      pend -= cut
      put(plain.slice(cut))
    }
  }
  emit()
  return { lines: finish(lines), links }
}
