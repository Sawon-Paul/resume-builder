# Resume Builder

A free resume builder that runs entirely in the browser. Upload a resume or start fresh, check it, fix it, restyle it and download it.

## Run it

```
npm install
npm run dev
```

Then open http://localhost:5173.

## Put it online

`npm run release` builds the site and publishes it to GitHub Pages: https://sawon-paul.github.io/resume-builder/

It is plain static files with no server or database, so `dist` also works on any other static host.

## Where things are

| Folder | What it does |
|---|---|
| `src/model.ts` | The shape of a resume. Everything reads and writes this. |
| `src/import` | File readers, then `parse.ts` turns text into a resume |
| `src/review` | Score, fixes, job matching, spelling, example lines by job |
| `src/pdf` | Templates and fonts |
| `src/export` | Word, ODT, RTF, text, Markdown, HTML, pictures, JSON |
| `src/ui` | The screens |
| `src/i18n` | Bengali menus. Add a line to `bn.ts` when you add text to a screen |
| `scripts/pages.mjs` | Privacy page, help pages and sitemap |

Change the site's name in `src/ui/App.tsx`, `src/ui/Editor.tsx`, `index.html` and `public/manifest.webmanifest`.
To add a template, add an entry in `src/pdf/templates.ts` and run `npm run thumbs`.

## Tests

`npm run test:all` runs everything (needs Google Chrome, plus Python with `python-docx` for the Word samples). `npm run test:site` tests the finished build.

## Notes for this setup

- Vite stays on version 7 with the WebAssembly build of Rollup: Windows Smart App Control blocks the native files of newer versions.
- `public/ocr/eng.traineddata.gz` is the English reading data for scans. `public/fonts` holds the Japanese, Korean, Chinese, Arabic, Thai and Tamil fonts.
