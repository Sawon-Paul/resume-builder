"""Word resumes as people make them: real styles, and a table layout with contacts in the page header."""
import sys
from docx import Document
from docx.shared import Pt
from docx.enum.text import WD_TAB_ALIGNMENT
from docx.shared import Inches
out = sys.argv[1]
J = [("Senior Software Engineer", "Brightwave Technologies", "Austin, TX", "Jan 2020 – Present", ["Responsible for leading the migration of a monolithic billing platform to microservices", "Mentored 4 junior engineers and ran weekly code reviews"]),
     ("Software Engineer", "Harbor Analytics Inc.", "Denver, CO", "Jun 2016 – Dec 2019", ["Built customer dashboards used by 1,200 clients", "Wrote ETL jobs in Python that processed 4 TB of data per day"])]
SK = "Python, Go, TypeScript, SQL, AWS, Docker, Kubernetes, Terraform"
d = Document()
d.add_heading("Daniel Reyes", 0); d.add_paragraph("Senior Software Engineer")
d.add_paragraph("daniel.reyes@example.com | (512) 555-0147 | Austin, TX | linkedin.com/in/danielreyes")
d.add_heading("Work Experience", 1)
for t, o, l, w, b in J:
    p = d.add_paragraph(); p.paragraph_format.tab_stops.add_tab_stop(Inches(6), WD_TAB_ALIGNMENT.RIGHT)
    p.add_run(t).bold = True; p.add_run("\t" + w)
    d.add_paragraph(f"{o}, {l}")
    for x in b: d.add_paragraph(x, style="List Bullet")
d.add_heading("Education", 1); d.add_paragraph("Bachelor of Science in Computer Science, University of Colorado Boulder, 2012 – 2016")
d.add_heading("Skills", 1); d.add_paragraph(SK)
d.save(out + "/word_styles.docx")

d = Document()
h = d.sections[0].header.paragraphs[0]; r = h.add_run("Daniel Reyes"); r.bold = True; r.font.size = Pt(22)
d.sections[0].header.add_paragraph("daniel.reyes@example.com  (512) 555-0147  Austin, TX  linkedin.com/in/danielreyes")
def head(t):
    r = d.add_paragraph().add_run(t); r.bold = True; r.font.size = Pt(14)
head("Employment")
t = d.add_table(rows=0, cols=2)
for ti, o, l, w, b in J:
    c = t.add_row().cells
    c[0].text = w
    c[1].text = ""; c[1].paragraphs[0].add_run(ti).bold = True; c[1].add_paragraph(o)
    for x in b: c[1].add_paragraph(x, style="List Bullet")
head("Education")
t = d.add_table(rows=1, cols=2); t.rows[0].cells[0].text = "2012 – 2016"; t.rows[0].cells[1].text = "Bachelor of Science in Computer Science, University of Colorado Boulder"
head("Skills"); d.add_paragraph(SK)
d.save(out + "/word_table.docx")
