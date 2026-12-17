export interface Template {
  id: string
  name: string
  blurb: string
  /** one column in plain reading order */
  ats: boolean
  layout: 'single' | 'left' | 'right'
  header: 'left' | 'center' | 'band' | 'split'
  heading: 'rule' | 'boxed' | 'caps' | 'thick' | 'gutter'
  /** starting look; each can be changed afterwards */
  font: string
  accent: string
  size: number
  spacing: number
  margin: number
}

export const TEMPLATES: Template[] = [
  { id: 'modern', name: 'Modern', blurb: 'Clean and current. Works for nearly any job.', ats: true, layout: 'single', header: 'left', heading: 'rule', font: 'Inter', accent: '#0b5d4b', size: 10, spacing: 1, margin: 44 },
  { id: 'classic', name: 'Classic', blurb: 'Centred and traditional. Law, finance, government.', ats: true, layout: 'single', header: 'center', heading: 'rule', font: 'Source Serif 4', accent: '#1c1c1c', size: 10.5, spacing: 1, margin: 50 },
  { id: 'executive', name: 'Executive', blurb: 'Confident headings with room to breathe.', ats: true, layout: 'single', header: 'split', heading: 'thick', font: 'EB Garamond', accent: '#23395b', size: 11.5, spacing: 1.1, margin: 52 },
  { id: 'compact', name: 'Compact', blurb: 'Fits a long career on fewer pages.', ats: true, layout: 'single', header: 'left', heading: 'caps', font: 'Source Sans 3', accent: '#333333', size: 10, spacing: 0.75, margin: 36 },
  { id: 'technical', name: 'Technical', blurb: 'Crisp and structured. Engineering and IT.', ats: true, layout: 'single', header: 'split', heading: 'boxed', font: 'IBM Plex Sans', accent: '#1d4e89', size: 9.5, spacing: 0.9, margin: 42 },
  { id: 'margin', name: 'Margin', blurb: 'Headings sit beside the text, easy to scan.', ats: false, layout: 'single', header: 'left', heading: 'gutter', font: 'Lato', accent: '#7a2e3a', size: 10, spacing: 1, margin: 44 },
  { id: 'banner', name: 'Banner', blurb: 'A colour header that stands out when emailed.', ats: true, layout: 'single', header: 'band', heading: 'caps', font: 'Lato', accent: '#2b4c5e', size: 10, spacing: 1, margin: 44 },
  { id: 'sidebar', name: 'Sidebar', blurb: 'Skills and contacts down the side. For handing over in person.', ats: false, layout: 'left', header: 'left', heading: 'caps', font: 'Inter', accent: '#37474f', size: 9.5, spacing: 1, margin: 36 },
  { id: 'duo', name: 'Duo', blurb: 'Two light columns. For portfolios and print.', ats: false, layout: 'right', header: 'left', heading: 'rule', font: 'Source Sans 3', accent: '#8a3b12', size: 10, spacing: 1, margin: 40 },
]
export const templateOf = (id: string): Template => TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0]
