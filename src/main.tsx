import '@fontsource-variable/hanken-grotesk'
import './ui/style.css'
import { createRoot } from 'react-dom/client'
import { loadWords } from './i18n'
import { App } from './ui/App'

// Keeps a copy of the site on the device so it opens offline.
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {})

// After an update the old files are gone. If this page still asks for one, load the new version, but never in a loop.
addEventListener('vite:preloadError', () => {
  try {
    if (!navigator.onLine || Date.now() - Number(sessionStorage.getItem('refreshed') ?? 0) < 60000) return
    sessionStorage.setItem('refreshed', String(Date.now()))
  } catch { return }
  location.reload()
})

// If the translation can't load, English still works.
loadWords().catch(console.warn).then(() => createRoot(document.getElementById('root')!).render(<App />))
