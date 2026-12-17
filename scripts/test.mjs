// VS Code may open this folder as "c:\", which makes Vitest load itself twice. Start it from "C:\".
import { spawnSync } from 'node:child_process'
const cwd = process.cwd().replace(/^[a-z]:/, (d) => d.toUpperCase())
process.exit(spawnSync(process.execPath, [cwd + '/node_modules/vitest/vitest.mjs', 'run'], { cwd, stdio: 'inherit' }).status ?? 1)
