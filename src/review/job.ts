import { newGroup, newSection, visible, type Resume } from '../model'
import { KNOWN_SKILLS } from './words'

export interface Match { score: number; found: string[]; missing: string[] }

const STOP = new Set('a an and are as at be been by can could do does for from has have he her his how if in into is it its may more most must not of on or our out per she should so such than that the their them then there these they this those to up us was we were what when where which who will with would you your about across after all also any based best both each etc every get help here including just like make many new next other over own part plus role same see some strong team teams through time under use using very via want way well while within without work working years year day days experience experienced ability skills skill job jobs company candidate candidates position apply looking join required requirements responsibilities preferred qualifications opportunity benefits salary equal employer ideal successful knowledge understanding excellent good great knowledge bonus nice ensure support environment including degree level minimum'.split(' '))

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const has = (text: string, term: string) => new RegExp(`(?<![\\p{L}\\p{N}])${esc(term).replace(/[ -]/g, '[ -]')}(?:s|es)?(?![\\p{L}\\p{N}+#])`, 'iu').test(text)

const ALIAS: [string, string][] = [
  ['amazon web services', 'aws'], ['google cloud', 'gcp'], ['ci/cd', 'continuous integration'], ['search engine optimization', 'seo'], ['user experience', 'ux'],
  ['user interface', 'ui'], ['artificial intelligence', 'ai'], ['frontend', 'front end'], ['backend', 'back end'], ['full stack', 'fullstack'], ['rest apis', 'rest api'], ['rest apis', 'restful apis'],
  ['react', 'react.js'], ['react', 'reactjs'], ['node.js', 'nodejs'], ['vue.js', 'vue'], ['next.js', 'nextjs'], ['golang', 'go'], ['kubernetes', 'k8s'], ['postgresql', 'postgres'], ['machine learning', 'ml'],
  ['cybersecurity', 'cyber security'], ['crm', 'customer relationship management'], ['powerpoint', 'ppt'], ['excel', 'microsoft excel'], ['javascript', 'js'], ['typescript', 'ts'],
]
const hasAny = (text: string, term: string) => has(text, term) || ALIAS.some(([a, b]) => (a === term && b !== 'go' && has(text, b)) || (b === term && has(text, a)))

export function plain(r: Resume): string {
  const v = visible(r)
  return [v.basics.title, ...v.sections.flatMap((s) => [s.text, ...s.entries.flatMap((e) => [e.title, e.org, ...e.bullets]), ...s.groups.flatMap((g) => [g.name, ...g.tags])])].join('\n')
}

export function keywords(ad: string): string[] {
  const known = KNOWN_SKILLS.filter((k) => has(ad, k))
  // Prefer "project management" over its parts, "node.js" over "node"
  const keep = known.filter((k) => !known.some((o) => o !== k && o.length > k.length && has(o, k) && !has(ad.replace(new RegExp(esc(o).replace(/[ -]/g, '[ -]'), 'gi'), ' '), k)))
  // Names this list doesn't know: capitalised mid-sentence, or repeated.
  const extra = new Map<string, number>()
  for (const m of ad.matchAll(/(?<=[\p{Ll},(/] ?)(?:\p{Lu}[\p{L}\p{N}+#.]*[\p{L}\p{N}+#])/gu)) {
    const w = m[0]
    if (STOP.has(w.toLowerCase()) || w.length < 2) continue
    extra.set(w, (extra.get(w) ?? 0) + 1)
  }
  const more = [...extra].filter(([w, n]) => (n > 1 || /^[A-Z]{2,6}$|[a-z][A-Z]|[+#]|\d/.test(w)) && !keep.some((k) => has(k, w) || has(w, k))).map(([w]) => w)
  const count = (k: string) => ad.toLowerCase().split(k.toLowerCase()).length
  return [...keep, ...more].sort((a, b) => count(b) - count(a)).slice(0, 40)
}

export function matchJob(r: Resume, ad: string): Match | null {
  const ks = keywords(ad)
  if (ks.length < 3) return null
  const text = plain(r)
  const found = ks.filter((k) => hasAny(text, k)), missing = ks.filter((k) => !hasAny(text, k))
  return { score: Math.round((found.length / ks.length) * 100), found, missing }
}

const SHOW = new Map('SQL,HTML,CSS,PHP,AWS,GCP,SEO,SEM,CRM,ERP,KPIs,OKRs,GAAP,IFRS,GDPR,HIPAA,PMP,CPA,CFA,ACCA,ITIL,OSHA,HACCP,CPR,SAP,PLC,JavaScript,TypeScript,GitHub,GitLab,GitHub Actions,PostgreSQL,MySQL,MongoDB,GraphQL,gRPC,NoSQL,Node.js,Next.js,Vue.js,FastAPI,PowerPoint,Power BI,BigQuery,RabbitMQ,PyTorch,TensorFlow,NumPy,scikit-learn,dbt,WordPress,HubSpot,QuickBooks,NetSuite,AutoCAD,SolidWorks,InDesign,DevOps,CI/CD,REST APIs,UX design,UI design,A/B testing,iOS,ISO 9001,ISO 27001,SOC 2,C++,C#,.NET'.split(',').map((x) => [x.toLowerCase(), x]))
export const showSkill = (k: string) => SHOW.get(k) ?? (k === k.toLowerCase() ? k.charAt(0).toUpperCase() + k.slice(1) : k)

export function addSkill(r: Resume, k: string): Resume {
  const name = showSkill(k)
  const s = r.sections.find((x) => x.type === 'skills')
  if (!s) return { ...r, sections: [...r.sections, newSection('skills', { groups: [newGroup('', [name])] })] }
  const groups = s.groups.length ? s.groups.map((g, i) => (i === s.groups.length - 1 ? { ...g, tags: [...g.tags, name] } : g)) : [newGroup('', [name])]
  return { ...r, sections: r.sections.map((x) => (x === s ? { ...x, hidden: false, groups } : x)) }
}
