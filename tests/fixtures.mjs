// Resumes as other tools make them, in layouts this site does not produce itself.
const J = [
  { t: 'Senior Software Engineer', o: 'Brightwave Technologies', l: 'Austin, TX', d: 'January 2020 - Present', b: ['Responsible for leading the migration of a monolithic billing platform to microservices, which reduced deployment time from two days to under fifteen minutes', 'Mentored 4 junior engineers and ran weekly code reviews', 'Cut AWS spend by 32% by rightsizing clusters'] },
  { t: 'Software Engineer', o: 'Harbor Analytics Inc.', l: 'Denver, CO', d: 'June 2016 - December 2019', b: ['Built customer dashboards used by 1,200 clients', 'Wrote ETL jobs in Python that processed 4 TB of data per day'] },
]
const css = 'body{font:11pt Arial;margin:0}h1{font-size:24pt;margin:0}ul{margin:4px 0 10px;padding-left:18px}p{margin:2px 0}'
const ul = (b) => `<ul>${b.map((x) => `<li>${x}</li>`).join('')}</ul>`
export const LAYOUTS = {
  // title + right-aligned dates, company below
  dates_right: `<style>${css}h2{font-size:13pt;border-bottom:1px solid;margin:14px 0 6px}.r{display:flex;justify-content:space-between}</style><h1>Daniel Reyes</h1><p>Senior Software Engineer</p><p>daniel.reyes@example.com | (512) 555-0147 | Austin, TX | linkedin.com/in/danielreyes</p>
<h2>Professional Summary</h2><p>Software engineer with nine years of experience building reliable data products for finance and logistics companies. Comfortable leading small teams and working directly with customers to understand what they need.</p>
<h2>Work Experience</h2>${J.map((j) => `<div class=r><b>${j.t}</b><span>${j.d}</span></div><p><i>${j.o}, ${j.l}</i></p>${ul(j.b)}`).join('')}
<h2>Education</h2><div class=r><b>Bachelor of Science in Computer Science</b><span>2012 - 2016</span></div><p>University of Colorado Boulder</p><h2>Technical Skills</h2><p><b>Languages:</b> Python, Go, TypeScript, SQL</p><p><b>Tools:</b> AWS, Docker, Kubernetes, Terraform</p><h2>Certifications</h2><ul><li>AWS Certified Solutions Architect, 2021</li><li>Certified Kubernetes Administrator, 2022</li></ul>`,
  // company first in caps, title below, caps headings, centred
  org_first: `<style>${css}body{font-family:'Times New Roman'}h1,.c{text-align:center}h2{font-size:11pt;text-transform:uppercase;border-bottom:1px solid;margin:12px 0 4px}.r{display:flex;justify-content:space-between}</style><h1>DANIEL REYES</h1><p class=c>Austin, TX • (512) 555-0147 • daniel.reyes@example.com • linkedin.com/in/danielreyes</p>
<h2>Education</h2><div class=r><b>University of Colorado Boulder</b><span>Boulder, CO</span></div><div class=r><i>Bachelor of Science in Computer Science</i><span>May 2016</span></div>
<h2>Experience</h2>${J.map((j) => `<div class=r><b>${j.o}</b><span>${j.l}</span></div><div class=r><i>${j.t}</i><span>${j.d}</span></div>${ul(j.b)}`).join('')}<h2>Skills</h2><p>Python, Go, TypeScript, SQL, AWS, Docker, Kubernetes, Terraform</p><h2>Community Talks</h2><ul><li>Spoke at PyTexas 2022 about data pipelines</li></ul>`,
  // tinted sidebar with contact and skills, name in main column
  sidebar: `<style>${css}body{display:flex}aside{width:32%;background:#e8ecf2;padding:24px;box-sizing:border-box;height:1050px}main{flex:1;padding:24px}h2{font-size:13pt;color:#235;margin:14px 0 6px}</style><aside><h2>Contact</h2><p>daniel.reyes@example.com</p><p>(512) 555-0147</p><p>Austin, TX</p><p>linkedin.com/in/danielreyes</p><h2>Skills</h2><ul><li>Python</li><li>Go</li><li>TypeScript</li><li>SQL</li><li>AWS</li><li>Docker</li><li>Kubernetes</li><li>Terraform</li></ul><h2>Languages</h2><p>English</p><p>Spanish</p></aside><main><h1>Daniel Reyes</h1><p>Senior Software Engineer</p><h2>Profile</h2><p>Software engineer with nine years of experience building reliable data products for finance and logistics companies.</p><h2>Experience</h2>${J.map((j) => `<p><b>${j.t}</b></p><p>${j.o} | ${j.d}</p>${ul(j.b)}`).join('')}<h2>Education</h2><p><b>Bachelor of Science in Computer Science</b></p><p>University of Colorado Boulder | 2012 - 2016</p></main>`,
  // dates in a narrow left column
  dates_left: `<style>${css}h2{font-size:13pt;margin:14px 0 6px}.r{display:grid;grid-template-columns:150px 1fr}</style><h1>Daniel Reyes</h1><p>Email: daniel.reyes@example.com</p><p>Phone: (512) 555-0147</p><p>Address: Austin, TX</p><p>LinkedIn: linkedin.com/in/danielreyes</p><h2>Employment History</h2>${J.map((j) => `<div class=r><span>${j.d.replace('January', '01/').replace('June', '06/').replace('December', '12/').replace(/ (?=\d{4})/g, '')}</span><div><p><b>${j.t}</b>, ${j.o}</p>${ul(j.b)}</div></div>`).join('')}<h2>Education</h2><div class=r><span>2012 - 2016</span><div><p><b>Bachelor of Science in Computer Science</b></p><p>University of Colorado Boulder</p></div></div><h2>Skills</h2><p>Python, Go, TypeScript, SQL, AWS, Docker, Kubernetes, Terraform</p>`,
}
export const PLAIN = `Daniel Reyes
Senior Software Engineer
daniel.reyes@example.com
(512) 555-0147
Austin, TX
linkedin.com/in/danielreyes

EXPERIENCE

Senior Software Engineer at Brightwave Technologies
Jan 2020 - Present
- ${J[0].b[0]}
- ${J[0].b[1]}
- ${J[0].b[2]}

Software Engineer at Harbor Analytics Inc.
Jun 2016 - Dec 2019
- ${J[1].b[0]}
- ${J[1].b[1]}

EDUCATION
Bachelor of Science in Computer Science, University of Colorado Boulder
2012 - 2016

SKILLS
Python, Go, TypeScript, SQL, AWS, Docker, Kubernetes, Terraform
`
export const JOBS = J
