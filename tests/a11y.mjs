// Automatic accessibility checks on every screen, light and dark.
import { readFileSync } from 'node:fs'
import { launch, check, finish, openApp, url } from './harness.mjs'
const axe = readFileSync('node_modules/axe-core/axe.min.js', 'utf8')
const browser = await launch()
for (const colorScheme of ['light', 'dark']) {
  const p = await openApp(browser, { colorScheme })
  const scan = async (name) => {
    await p.evaluate(axe)
    const v = await p.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] })).violations.map((x) => `${x.id}: ${x.nodes.slice(0, 3).map((n) => n.target + ' ' + (n.any[0]?.message ?? '')).join(' | ')}`))
    check('accessibility', `${name} (${colorScheme})`, !v.length, '\n   ' + v.join('\n   '))
  }
  await scan('home')
  await p.getByRole('button', { name: 'Help me make one' }).click(); await scan('guide')
  await p.getByRole('button', { name: 'Next' }).click(); await p.getByRole('button', { name: 'Next' }).click(); await scan('guide step 3')
  for (let i = 0; i < 3; i++) await p.getByRole('button', { name: 'Back' }).click()
  await p.getByRole('button', { name: 'See an example' }).click()
  await p.waitForSelector('.preview[data-state=ok] canvas')
  for (const t of ['Content', 'Design', 'Check', 'Job and letter']) { await p.getByRole('tab', { name: t }).click(); await p.waitForTimeout(300); await scan(t) }
  await p.getByRole('button', { name: 'Download', exact: true }).click(); await scan('download menu')
  await p.goto((await url()) + 'privacy/'); await scan('privacy page')
}
await finish(browser)
