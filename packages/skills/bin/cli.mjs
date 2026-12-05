#!/usr/bin/env node
/**
 * jsxu-skills — install this package's Claude Code skills into a project
 * or into the user's global skills directory.
 *
 *   npx @jsxu/skills list               # show bundled skills
 *   npx @jsxu/skills install            # copy into ./.claude/skills
 *   npx @jsxu/skills install --global   # copy into ~/.claude/skills
 *   npx @jsxu/skills install --force    # overwrite existing bundled files
 */
import { cpSync, existsSync, mkdirSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const skillsDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'skills')
const [command = 'help', ...flags] = process.argv.slice(2)

function bundledSkills() {
  return readdirSync(skillsDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && existsSync(join(skillsDir, e.name, 'SKILL.md')))
    .map((e) => e.name)
}

if (command === 'list') {
  for (const name of bundledSkills()) console.log(name)
} else if (command === 'install') {
  const force = flags.includes('--force')
  const target = flags.includes('--global')
    ? join(homedir(), '.claude', 'skills')
    : join(process.cwd(), '.claude', 'skills')
  mkdirSync(target, { recursive: true })
  for (const name of bundledSkills()) {
    const destination = join(target, name)
    const preserveExisting = !force && existsSync(destination)
    cpSync(join(skillsDir, name), destination, { recursive: true, force })
    console.log(`installed ${name} -> ${destination}${preserveExisting ? ' (kept existing files)' : ''}`)
  }
} else {
  console.log('Usage: jsxu-skills list | install [--global] [--force]')
  process.exit(command === 'help' ? 0 : 1)
}
