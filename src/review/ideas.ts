/** Example lines for common jobs. [Square brackets] mark what the person must fill in; the checker flags any left over. */
export interface Job { id: string; name: string; match: RegExp; skills: string[]; lines: string[] }
const j = (id: string, name: string, match: RegExp, skills: string, lines: string): Job => ({ id, name, match, skills: skills.split(', '), lines: lines.split('|') })

export const JOBS: Job[] = [
  j('none', 'No job yet / student', /student|intern|trainee|volunteer|club|society/i, 'Teamwork, Communication, Microsoft Office, Time management, Research, Presentation, Problem solving, Event planning',
    'Organised [event or activity] for [number] people|Worked in a team of [number] to complete [project], finishing [on time / early]|Researched [topic] and presented the results to [audience]|Balanced [number] hours of work a week with full-time study|Tutored [number] students in [subject]'),
  j('retail', 'Shop or cashier', /retail|shop|store|cashier|sales assistant|merchandis/i, 'Customer service, Cash handling, Point of sale, Stock control, Merchandising, Visual displays, Teamwork, Conflict resolution',
    'Served around [number] customers a day and handled cash and card payments|Balanced the till at the end of each shift with [number]% accuracy|Restocked shelves and set up displays for [department]|Resolved customer complaints and returns at the counter|Trained [number] new team members'),
  j('support', 'Customer support', /support|call cent|customer (?:care|service)|help ?desk/i, 'Customer service, Zendesk, Live chat, Phone support, Troubleshooting, CRM, Active listening, Typing',
    'Answered [number] customer questions a day by phone, email and chat|Solved [number]% of issues on first contact|Kept a customer satisfaction score of [score]|Wrote [number] help articles that cut repeat questions|Passed product problems to the technical team with clear notes'),
  j('sales', 'Sales', /sales|business development|account (?:exec|manag)/i, 'Lead generation, Negotiation, CRM, Cold calling, Account management, Presentations, Sales forecasting, Salesforce',
    'Sold [amount] of [product] in [period], reaching [number]% of target|Won [number] new accounts in [region or sector]|Called [number] prospects a week and booked [number] meetings|Negotiated contracts worth [amount]|Kept [number]% of existing customers year on year'),
  j('office', 'Office or admin', /admin|office|secretar|reception|assistant|clerk|data entry/i, 'Microsoft Office, Excel, Scheduling, Data entry, Filing, Email management, Bookkeeping, Minute taking',
    'Managed calendars and travel for [number] people|Entered [number] records a day with [number]% accuracy|Greeted visitors and handled [number] calls a day|Set up a new filing system that made documents faster to find|Prepared monthly reports for [who]'),
  j('data', 'Data analyst', /data (?:analyst|scien|engineer)|analyst|analytics/i, 'SQL, Excel, Python, Power BI, Tableau, Data cleaning, Statistics, Reporting',
    'Built a dashboard in [tool] that [who] uses every week|Analysed [number] rows of [type of data] to find [insight]|Automated a report, saving [number] hours a week|Found [problem] in the data, which led to [change]|Presented findings to [audience]'),
  j('software', 'Software or IT', /software|developer|programmer|devops|full.?stack|front.?end|back.?end|\bweb\b|\bit\b/i, 'JavaScript, Python, SQL, Git, React, Node.js, Testing, Linux',
    'Built [feature or app] with [technology], used by [number] people|Cut page load time from [time] to [time]|Fixed [number] bugs and added automated tests|Designed a database for [purpose]|Moved [system] to [platform] with no downtime'),
  j('teacher', 'Teacher or tutor', /teach|tutor|lectur|instructor|professor/i, 'Lesson planning, Classroom management, Curriculum development, Assessment, Parent communication, Google Classroom, Public speaking, Mentoring',
    'Taught [subject] to [number] students aged [ages]|Raised the pass rate from [number]% to [number]%|Planned and delivered [number] lessons a week|Ran [club or activity] for [number] students|Met parents each term to discuss progress'),
  j('care', 'Nurse or care worker', /nurs|\bcarer?\b|health|medical|midwi/i, 'Patient care, Vital signs, Medication administration, Infection control, Record keeping, First aid, Care planning, CPR',
    'Cared for [number] patients per shift on a [type] ward|Gave medication and recorded vital signs accurately|Trained [number] new staff in [procedure]|Supported families with clear, kind updates|Followed infection control rules with no incidents in [period]'),
  j('food', 'Restaurant or kitchen', /cook|chef|kitchen|waiter|waitress|restaurant|barista|food/i, 'Food safety, Food preparation, Customer service, Cash handling, Menu knowledge, Teamwork, Stock control, Cleaning',
    'Prepared [number] meals per shift to [standard]|Served [number] tables at once during busy hours|Cut food waste by [number]% through better stock checks|Kept the kitchen at a hygiene rating of [rating]|Trained [number] new staff on the menu'),
  j('driver', 'Driver or warehouse', /driver|deliver|warehouse|logistic|forklift|courier/i, 'Safe driving, Route planning, Forklift, Inventory management, Order picking, Loading, Vehicle checks, Time management',
    'Delivered [number] parcels a day with [number]% on time|Drove [number] km a week with no accidents in [period]|Picked and packed [number] orders per shift|Carried out daily vehicle safety checks|Loaded and unloaded stock worth [amount]'),
  j('factory', 'Factory or production', /factory|production|garment|machine|assembly|quality control/i, 'Machine operation, Quality control, Production targets, Safety procedures, Maintenance, Teamwork, Sewing, Lean manufacturing',
    'Operated [machine] to produce [number] units per shift|Checked product quality and cut defects by [number]%|Met the production target in [number] of [number] months|Reported faults early, which reduced machine downtime|Led a line of [number] workers'),
  j('build', 'Construction or trades', /construct|electric|plumb|carpent|weld|mason|civil|mechanic|\bsite\b/i, 'Blueprint reading, Health and safety, Power tools, Site supervision, Measuring, Maintenance, Project planning, AutoCAD',
    'Completed [number] projects worth [amount] on time|Installed [what] in [number] buildings|Read technical drawings and measured materials accurately|Followed safety rules with no accidents in [period]|Supervised [number] workers on site'),
  j('accounts', 'Accounting or finance', /account|financ|audit|bookkeep|payroll|bank/i, 'Excel, Bookkeeping, Bank reconciliation, Accounts payable, Payroll, Tax preparation, QuickBooks, Financial reporting',
    'Processed [number] invoices a month with [number]% accuracy|Reconciled [number] bank accounts every month|Prepared payroll for [number] employees|Cut month-end closing from [number] to [number] days|Found [amount] in billing errors'),
  j('marketing', 'Marketing or social media', /market|social media|content|\bseo\b|brand/i, 'Social media, Content creation, SEO, Google Analytics, Canva, Email marketing, Copywriting, Paid ads',
    'Grew [platform] followers from [number] to [number] in [period]|Wrote [number] posts a week for [audience]|Ran a campaign that brought [number] leads for [amount]|Raised email open rate from [number]% to [number]%|Planned a content calendar for [number] channels'),
  j('design', 'Design or creative', /design|artist|photograph|video|creative|illustrat/i, 'Photoshop, Illustrator, Figma, Typography, Branding, Video editing, Layout, Client communication',
    'Designed [what] for [number] clients|Created a brand style used across [number] products|Edited [number] videos a month for [channel]|Took a project from first sketch to delivery in [number] weeks|Presented ideas to clients and worked in their feedback'),
  j('manager', 'Manager or team leader', /manager|supervis|team lead|head of|director|coordinator/i, 'Team leadership, Budgeting, Hiring, Project management, Scheduling, Reporting, Coaching, Process improvement',
    'Led a team of [number] people across [number] locations|Managed a yearly budget of [amount]|Cut costs by [number]% by [how]|Hired and trained [number] people|Introduced [process], which saved [number] hours a week'),
]

export const jobFor = (title: string): Job | undefined =>
  title.trim() ? JOBS.slice(1).find((x) => x.match.test(title)) ?? (JOBS[0].match.test(title) ? JOBS[0] : undefined) : undefined
