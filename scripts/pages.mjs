// The plain information pages. vite.config.ts writes them into the built site.
export const SITE = 'https://sawon-paul.github.io/resume-builder/'
const REPORT = 'https://github.com/Sawon-Paul/resume-builder/issues/new'

const PAGES = {
  'ats-resume-checker': {
    title: 'Free ATS resume checker, no sign-up',
    description: 'Check whether hiring software can read your resume. See the exact text it gets, fix the problems and download a clean copy. Free, with no account.',
    h1: 'Check your resume for hiring software',
    cta: 'Check my resume',
    body: `<p>Many employers collect applications in an applicant tracking system, or ATS. It pulls the text out of your file and sorts it into fields such as job title, company and dates. If it can’t read your layout, your details land in the wrong place or go missing.</p>
<h2>What gets checked</h2>
<ul>
<li><b>Reading order.</b> Side-by-side columns can be mixed together.</li>
<li><b>Headings.</b> “Experience” is recognised. “My journey” may not be.</li>
<li><b>Dates.</b> One clear format, such as Mar 2021, newest job first.</li>
<li><b>Missing basics.</b> Email, phone, location, job titles, companies.</li>
<li><b>Writing.</b> Spelling, weak openings, repeated lines, and results without numbers.</li>
</ul>
<h2>See what the software sees</h2>
<p>Open the Check tab and choose “Read my PDF”. You get the text read back out of your finished file. If it’s complete and in order, most systems should manage too.</p>
<h2>What a score can’t tell you</h2>
<p>There is no official ATS score, and each employer sets up its software differently. Be wary of any site that promises a pass. The score here is a to-do list: it shows what to fix and how much each thing matters.</p>`,
  },
  'pdf-resume-to-word': {
    title: 'Turn a PDF resume into an editable Word file, free',
    description: 'Upload a PDF resume, edit the text, and download it as Word, PDF or nine other formats. Your file stays on your device. Free, with no account.',
    h1: 'Turn your PDF resume into a Word file you can edit',
    cta: 'Upload my PDF',
    body: `<p>Lost the original and only have the PDF? Upload it here. Your name, jobs, dates, bullet points and skills are sorted into fields you can edit, then saved as a tidy Word document.</p>
<h2>How it works</h2>
<ol>
<li>Upload the PDF. A scan or a phone photo works too, though it takes longer.</li>
<li>Look over the result. Anything that couldn’t be placed is listed for you.</li>
<li>Edit what you like, then choose Download and Word (.docx).</li>
</ol>
<h2>Will it look the same as my PDF?</h2>
<p>No. The words are kept and the design is rebuilt in a clean template you can change. Copying a PDF’s exact look into Word usually leaves text boxes that break when you type and confuse hiring software.</p>
<h2>Is my file uploaded?</h2>
<p>No. It’s read by your own browser and isn’t sent to a server.</p>`,
  },
  'resume-with-no-experience': {
    title: 'How to write a resume with no work experience',
    description: 'What to put on a first resume when you have no job history, with example lines you can adapt and a free step-by-step builder.',
    h1: 'Writing a resume when you’ve never had a job',
    cta: 'Make my first resume',
    body: `<p>Employers hiring for a first job know you won’t have a work history. They’re looking for signs that you turn up, learn and finish things.</p>
<h2>What to include</h2>
<ul>
<li><b>A one-line goal</b> that names the job you want.</li>
<li><b>Education near the top,</b> with your course and finishing date.</li>
<li><b>Anything you’ve done for others:</b> volunteering, clubs, tutoring, helping in a family business, school or university projects.</li>
<li><b>Skills you could show someone</b> tomorrow, such as Excel, a language or using a till.</li>
</ul>
<h2>Example lines</h2>
<p>Replace the brackets with your own facts, and only use a line if it’s true.</p>
<ul>
<li>Organised [event] for [number] people</li>
<li>Worked in a team of [number] to complete [project]</li>
<li>Tutored [number] students in [subject]</li>
<li>Served customers and handled cash in my family’s shop</li>
</ul>
<h2>What to leave out</h2>
<p>You don’t need your date of birth, religion, parents’ names or ID number unless the employer asks. Keep it to one page. Don’t invent a job: it’s easy to check.</p>`,
  },
  'cover-letter': {
    title: 'Free cover letter builder that uses your own resume',
    description: 'Make a cover letter from your resume and the job advert, then download it as PDF or Word. Free, with no account.',
    h1: 'Write a cover letter from your resume',
    cta: 'Start my letter',
    body: `<p>A good cover letter is short. It says which job you want, gives one or two results that prove you can do it, and says why this employer.</p>
<h2>How it works</h2>
<ol>
<li>Open or upload your resume, then go to “Job and letter”.</li>
<li>Paste the job advert and fill in the job title and employer.</li>
<li>Choose “Write a first draft”. It uses results already on your resume and never makes any up.</li>
<li>Fill in the marked gap in your own words, then download it as PDF or Word.</li>
</ol>
<h2>Keep it to half a page</h2>
<ul>
<li>Open with the job title and the company’s name.</li>
<li>Give your best matching result, with a number if you have one.</li>
<li>Write one honest sentence on why you want to work there.</li>
<li>End by saying you’d like to talk.</li>
</ul>`,
  },
  privacy: {
    title: 'Privacy',
    description: 'What happens to your resume here: it stays in your browser.',
    h1: 'Privacy',
    cta: 'Back to the resume builder',
    body: `<p>Last changed 17 December 2026.</p>
<h2>Your resume</h2>
<p>Your files are read, checked and turned into downloads by your own browser. They aren’t sent to us or to anyone else. There are no accounts, adverts, cookies or visitor tracking.</p>
<h2>What is saved</h2>
<p>Resumes you work on, your language choice and words you’ve marked as correct are saved in this browser. A pasted job advert is kept until you close the tab. The site also stores a copy of itself so it works offline. Anyone using the same browser profile can open your resumes, so on a shared computer delete them when you finish. Clearing the site’s data in your browser settings removes everything.</p>
<h2>The host</h2>
<p>The site is served by GitHub Pages. Like any web host, GitHub receives your IP address when your browser loads the pages, and it may log it for security. See <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub’s privacy statement</a>.</p>
<h2>When you choose to share</h2>
<p>“Reword it with a free AI chat” copies text for you to paste into a service you pick. That service’s own rules then apply. Your name, email, phone and links are left out, but your job history is included.</p>
<p><a href="${REPORT}">Problem reports</a> go to a public GitHub page. Don’t attach your resume or include private details.</p>`,
  },
}

const CSS = `:root{color-scheme:light dark;--bg:#f4f7f5;--ink:#14211d;--soft:#4c5a55;--green:#0b5d4b;--on:#fff;--line:#d5ded9}
@media(prefers-color-scheme:dark){:root{--bg:#121a17;--ink:#e8efec;--soft:#a9b8b2;--green:#6fd0b4;--on:#08251d;--line:#2c3a35}}
body{margin:0;background:var(--bg);color:var(--ink);font:1.08rem/1.65 system-ui,sans-serif}
header,main,footer{max-width:42rem;margin:auto;padding:1.2rem 1.25rem}
header a{display:inline-flex;gap:.6rem;align-items:center;font-weight:700;color:inherit;text-decoration:none}
h1{font-size:clamp(2rem,6vw,2.9rem);line-height:1.1;letter-spacing:-.02em;margin:1.2rem 0}
h2{font-size:1.35rem;line-height:1.3;margin:2.2rem 0 .5rem}li{margin:.4rem 0}a{color:var(--green)}
.go{display:inline-block;background:var(--green);color:var(--on);font-weight:650;padding:.8rem 1.4rem;border-radius:10px;text-decoration:none;margin:1.6rem 0}
:focus-visible{outline:3px solid var(--green);outline-offset:3px}
footer{display:flex;flex-wrap:wrap;gap:.4rem 1.4rem;border-top:1px solid var(--line);margin-top:2rem;padding-bottom:3rem}`

const NAV = { 'ats-resume-checker': 'ATS resume checker', 'pdf-resume-to-word': 'PDF resume to Word', 'resume-with-no-experience': 'First resume', 'cover-letter': 'Cover letters', privacy: 'Privacy' }

const page = (slug, p) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${p.title}${slug === 'privacy' ? ' – Resume Builder' : ''}</title>
<meta name="description" content="${p.description}">
<link rel="canonical" href="${SITE}${slug}/">
<meta property="og:title" content="${p.title}">
<meta property="og:description" content="${p.description}">
<meta property="og:url" content="${SITE}${slug}/">
<meta property="og:image" content="${SITE}icon-512.png">
<link rel="icon" href="../icon.svg" type="image/svg+xml">
<style>${CSS}</style>
</head>
<body>
<header><a href="../"><img src="../icon.svg" alt="" width="28" height="28">Resume Builder</a></header>
<main>
<h1>${p.h1}</h1>
${p.body}
<a class="go" href="../">${p.cta}</a>
</main>
<footer>${Object.entries(NAV).filter(([s]) => s !== slug).map(([s, n]) => `<a href="../${s}/">${n}</a>`).join('')}</footer>
</body>
</html>
`

/** File name → contents. */
export const pages = () => ({
  ...Object.fromEntries(Object.entries(PAGES).map(([s, p]) => [`${s}/index.html`, page(s, p)])),
  'sitemap.xml': `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', ...Object.keys(PAGES).map((s) => s + '/')].map((s) => `<url><loc>${SITE}${s}</loc></url>`).join('\n')}\n</urlset>\n`,
})
