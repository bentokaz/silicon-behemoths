// Builds the game and packs it as a Windows app: desktop/out/SiliconBehemoths-Setup.exe (the installer) and
// desktop/out/SiliconBehemoths-windows.zip (the folder the itch.io app installs).
import { execSync } from 'node:child_process'
import { cpSync, existsSync, rmSync } from 'node:fs'

const run = (cmd, cwd) => execSync(cmd, { cwd, stdio: 'inherit' })
run('npm run build')
rmSync('desktop/game', { recursive: true, force: true })
cpSync('dist', 'desktop/game', { recursive: true })
if (!existsSync('desktop/node_modules')) run('npm ci', 'desktop')
rmSync('desktop/out', { recursive: true, force: true })
run('npm run dist', 'desktop')
