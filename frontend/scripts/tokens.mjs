// Runs the design token generator with whichever Python the machine has:
//   npm run tokens          writes the generated files
//   npm run tokens:check    fails when a generated file is not what the generator produces (used by the CI)
import { spawnSync } from 'node:child_process'

const args = ['tokens/generate_tokens.py', ...process.argv.slice(2)]
const candidates = process.platform === 'win32' ? ['python', 'python3'] : ['python3', 'python']

for (const python of candidates) {
  const result = spawnSync(python, args, { stdio: 'inherit' })
  if (result.error?.code === 'ENOENT') continue
  process.exit(result.status ?? 1)
}
console.error('Python 3 is needed to generate the design tokens.')
process.exit(1)
