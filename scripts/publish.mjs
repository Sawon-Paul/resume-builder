// Builds the site and puts it online: source on "main", the finished site on "gh-pages".
// Works in a temporary copy, so the OneDrive folder never holds a second git repository.
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const REPO = 'https://github.com/Sawon-Paul/resume-builder.git'
const dry = process.argv.includes('--dry')
const root = process.cwd()
const work = mkdtempSync(join(tmpdir(), 'resume-site-'))
const git = (cwd, ...a) => execFileSync('git', ['-c', 'user.name=Sawon-Paul', '-c', 'user.email=Sawon-Paul@users.noreply.github.com', '-c', 'core.autocrlf=false', ...a], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim()
const message = process.argv.slice(2).filter((a) => !a.startsWith('--')).join(' ') || 'Update site'

function push(branch, fill) {
  const dir = join(work, branch)
  execFileSync('git', ['init', '-q', '-b', branch, dir])
  git(dir, 'remote', 'add', 'origin', REPO)
  if (!dry && git(dir, 'ls-remote', '--heads', 'origin', branch)) {
    git(dir, 'fetch', '-q', '--depth=1', 'origin', branch)
    git(dir, 'reset', '-q', '--hard', 'FETCH_HEAD')
    for (const f of readdirSync(dir)) if (f !== '.git') rmSync(join(dir, f), { recursive: true })
  }
  fill(dir)
  git(dir, 'add', '-A')
  if (!git(dir, 'status', '--porcelain')) return console.log(branch + ': nothing new')
  git(dir, 'commit', '-q', '-m', message, '-m', 'Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>')
  if (dry) return console.log(`${branch}: ${git(dir, 'ls-files').split('\n').length} files ready\n${branch === 'main' ? git(dir, 'ls-files') : ''}`)
  git(dir, 'push', '-q', 'origin', branch)
  console.log(branch + ': pushed')
}
if (!existsSync('dist/index.html')) throw new Error('Run "npm run build" first.')
try {
  push('main', (d) => { for (const f of readdirSync(root)) if (!['node_modules', 'dist', '.git', 'desktop.ini'].includes(f)) cpSync(join(root, f), join(d, f), { recursive: true, filter: (p) => !p.startsWith(join(root, 'tests', 'out')) }) })
  push('gh-pages', (d) => { cpSync(join(root, 'dist'), d, { recursive: true }); writeFileSync(join(d, '.nojekyll'), '') })
  if (!dry) console.log('Live in a minute or two: https://sawon-paul.github.io/resume-builder/')
} finally { rmSync(work, { recursive: true, force: true }) }
