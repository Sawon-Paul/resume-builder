import{h as f,v as d,k as b,i as $}from"./index-BcsBJ4O0.js";const x=l=>[l.basics.email,l.basics.phone,l.basics.location,...l.basics.links.map(f)].filter(Boolean),u=l=>[l.org,l.location].filter(Boolean).join(", ");function v(l){const s=d(l),e=[];e.push(s.basics.name,s.basics.title,x(s).join(" | "));for(const n of s.sections){e.push("",n.title.toUpperCase()),n.text&&e.push(n.text),n.entries.forEach((i,c)=>{c&&e.push(""),e.push([i.title,u(i),b(i)].filter(Boolean).join(" | ")),i.url&&e.push(f(i.url)),e.push(...i.bullets.map(o=>"- "+o))});for(const i of n.groups)e.push((i.name?i.name+": ":"")+i.tags.join(", "))}return e.filter((n,i)=>n||i>2&&e[i-1]!=="").join(`\r
`)+`\r
`}function k(l){const s=d(l),e=[],n=c=>c.replace(/([\\`*_[\]<>])/g,"\\$1");s.basics.name&&e.push("# "+n(s.basics.name),""),s.basics.title&&e.push(n(s.basics.title),"");const i=[s.basics.email,s.basics.phone,s.basics.location].filter(Boolean).map(n).concat(s.basics.links.map(c=>`[${f(c)}](${$(c)})`));i.length&&e.push(i.join(" | "),"");for(const c of s.sections){e.push("## "+n(c.title),""),c.text&&e.push(n(c.text).replace(/\n/g,`

`),"");for(const o of c.entries){const t=[o.title,u(o),b(o)].filter(Boolean).map(n).join(" | ");t&&e.push("### "+t,""),o.url&&e.push(`[${f(o.url)}](${$(o.url)})`,""),o.bullets.length&&e.push(...o.bullets.map(a=>"- "+n(a)),"")}for(const o of c.groups)e.push((o.name?`**${n(o.name)}:** `:"")+o.tags.map(n).join(", "),"")}return e.join(`
`).trim()+`
`}const p=l=>l.replace(/[&<>"]/g,s=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[s]),j=l=>p($(l));function w(l){const s=d(l),e=s.basics,n=s.design,i=[e.email&&`<a href="mailto:${p(e.email)}">${p(e.email)}</a>`,p(e.phone),p(e.location),...e.links.map(o=>`<a href="${j(o)}">${p(f(o))}</a>`)].filter(Boolean),c=s.sections.map(o=>`<section>
<h2>${p(o.title)}</h2>
${o.text?o.text.split(/\n+/).map(t=>`<p>${p(t)}</p>`).join(`
`):""}${o.entries.map(t=>`<article>
<h3>${p(t.title||u(t))}</h3>
${t.title&&u(t)?`<p class="sub">${p(u(t))}</p>
`:""}${b(t)?`<p class="date">${p(b(t))}</p>
`:""}${t.url?`<p><a href="${j(t.url)}">${p(f(t.url))}</a></p>
`:""}${t.bullets.length?`<ul>
${t.bullets.map(a=>`<li>${p(a)}</li>`).join(`
`)}
</ul>
`:""}</article>`).join(`
`)}${o.groups.map(t=>`<p>${t.name?`<strong>${p(t.name)}:</strong> `:""}${p(t.tags.join(", "))}</p>`).join(`
`)}
</section>`).join(`
`);return`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${p(e.name||"Resume")}</title>
<style>
body{max-width:46rem;margin:2.5rem auto;padding:0 1.25rem;font:16px/1.5 system-ui,sans-serif;color:#1b1f23;background:#fff}
h1{margin:0;font-size:2rem;color:${n.accent}}h2{margin:1.8rem 0 .6rem;font-size:1.15rem;color:${n.accent};border-bottom:1px solid ${n.accent}}
h3{margin:0;font-size:1rem}p{margin:.2rem 0}ul{margin:.3rem 0 0;padding-left:1.2rem}article+article{margin-top:1rem}
.sub{font-style:italic}.date{color:#50575e}a{color:inherit}.photo{float:right;width:6rem;height:6rem;object-fit:cover;border-radius:6px}
</style>
</head>
<body>
<header>
${e.photo&&e.showPhoto?`<img class="photo" alt="" src="${e.photo}">
`:""}<h1>${p(e.name)}</h1>
${e.title?`<p>${p(e.title)}</p>
`:""}<p>${i.join(" | ")}</p>
</header>
${c}
</body>
</html>
`}function M(l){const s=d(l),e=m=>[...m].flatMap(r=>/[\\{}]/.test(r)?["\\"+r]:r===`
`?["\\line "]:r<""?[r]:r.split("").map(h=>{const g=h.charCodeAt(0);return`\\u${g>32767?g-65536:g}?`})).join(""),n=(m,r="",h="")=>`\\pard${h}\\sa40 {${r} ${m}}\\par
`,i=m=>"\\fs"+Math.round(s.design.size*m*2),[c,o,t]=[1,3,5].map(m=>parseInt(s.design.accent.slice(m,m+2),16));let a=`{\\rtf1\\ansi\\ansicpg1252\\deff0{\\fonttbl{\\f0 Calibri;}}{\\colortbl;\\red${c}\\green${o}\\blue${t};}
\\margl1000\\margr1000\\margt900\\margb900
`;s.basics.name&&(a+=n(e(s.basics.name),"\\b\\cf1"+i(2.2))),s.basics.title&&(a+=n(e(s.basics.title),i(1.2))),a+=n(e(x(s).join(" | ")),i(.95));for(const m of s.sections){a+=n(e(m.title),"\\b\\cf1"+i(1.2),"\\sb240\\keepn"),m.text&&(a+=n(e(m.text),i(1)));for(const r of m.entries){const h=r.title||u(r);(h||b(r))&&(a+=n(e(h)+(b(r)?`\\tab\\b0 ${e(b(r))}`:""),"\\b"+i(1),"\\sb100\\keepn\\tqr\\tx9800")),r.title&&u(r)&&(a+=n(e(u(r)),"\\i"+i(1))),r.url&&(a+=n(e(f(r.url)),i(1)));for(const g of r.bullets)a+=`\\pard\\fi-260\\li260\\sa40 {${i(1)} \\bullet\\tab ${e(g)}}\\par
`}for(const r of m.groups)a+=n((r.name?`{\\b ${e(r.name)}: }`:"")+e(r.tags.join(", ")),i(1))}return a+"}"}function B(l){const s=d(l),e=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],n=t=>{const a=/^(\w{3}) (\d{4})$/.exec(t);return a&&e.includes(a[1])?`${a[2]}-${String(e.indexOf(a[1])+1).padStart(2,"0")}`:/^\d{4}$/.test(t)?t:void 0},i=t=>s.sections.filter(a=>a.type===t).flatMap(a=>a.entries),c=t=>s.sections.filter(a=>a.type===t).flatMap(a=>a.groups),o=t=>({startDate:n(t.start),endDate:n(t.end),url:t.url||void 0});return{$schema:"https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",basics:{name:s.basics.name,label:s.basics.title,email:s.basics.email,phone:s.basics.phone,summary:s.sections.find(t=>t.type==="summary")?.text,location:s.basics.location?{city:s.basics.location}:void 0,profiles:s.basics.links.map(t=>({network:f(t).split(/[./]/)[0],url:$(t)}))},work:i("experience").map(t=>({name:t.org,position:t.title,location:t.location||void 0,...o(t),highlights:t.bullets})),volunteer:i("volunteering").map(t=>({organization:t.org,position:t.title,...o(t),highlights:t.bullets})),education:i("education").map(t=>({institution:t.org,area:t.title,...o(t),courses:t.bullets})),awards:i("awards").map(t=>({title:t.title,awarder:t.org,date:n(t.end),summary:t.bullets.join(" ")||void 0})),certificates:i("certifications").map(t=>({name:t.title,issuer:t.org,date:n(t.end),url:t.url||void 0})),publications:i("publications").map(t=>({name:t.title,publisher:t.org,releaseDate:n(t.end),url:t.url||void 0})),skills:c("skills").map(t=>({name:t.name||"Skills",keywords:t.tags})),languages:c("languages").flatMap(t=>t.tags).map(t=>{const a=/^(.*?)\s*\((.*)\)$/.exec(t);return a?{language:a[1],fluency:a[2]}:{language:t}}),interests:c("interests").flatMap(t=>t.tags).map(t=>({name:t})),references:i("references").map(t=>({name:t.title,reference:t.bullets.join(" ")})),projects:i("projects").map(t=>({name:t.title,entity:t.org||void 0,...o(t),highlights:t.bullets}))}}export{x as contactBits,u as subline,w as toHtml,B as toJsonResume,k as toMarkdown,M as toRtf,v as toText};
