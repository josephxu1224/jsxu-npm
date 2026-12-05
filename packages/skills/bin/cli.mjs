#!/usr/bin/env node
import { cpSync, existsSync, mkdirSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const skillsDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'skills')
const defaultDirectory = '.agent/skills'
const platforms = new Map([
  ['claude-code', { project: '.claude/skills' }],
  ['codex', { project: '.agents/skills' }],
  ['antigravity', { project: '.agents/skills', personal: '.gemini/config/skills' }],
  ['cursor', { project: '.cursor/skills' }],
  ['copilot', { project: '.github/skills', personal: '.copilot/skills' }],
])
const aliases = new Map([
  ['claude', 'claude-code'],
  ['anti', 'antigravity'],
  ['github-copilot', 'copilot'],
])
const platformNames = [...platforms.keys()].join(', ')
const usage = `Usage: jsxu-skills list | install [--platform <name>] [--global] [--force]

Default directory: ${defaultDirectory}
Platforms: ${platformNames}
Aliases: claude, anti, github-copilot`

function bundledSkills() {
  return readdirSync(skillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(skillsDir, entry.name, 'SKILL.md')))
    .map((entry) => entry.name)
}

function install(args) {
  const { values } = parseArgs({
    args,
    options: {
      platform: { type: 'string' },
      global: { type: 'boolean' },
      force: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (values.help) {
    console.log(usage)
    return
  }

  const selection = values.platform?.trim().toLowerCase().replace(/\s+/g, '-')
  const directories = selection === undefined
    ? { project: defaultDirectory }
    : platforms.get(aliases.get(selection) ?? selection)
  if (!directories) {
    throw new Error(`Unknown platform ${JSON.stringify(values.platform)}. Choose one of: ${platformNames}.`)
  }

  const { project, personal = project } = directories
  const target = values.global ? join(homedir(), personal) : join(process.cwd(), project)
  const force = values.force ?? false
  mkdirSync(target, { recursive: true })
  for (const name of bundledSkills()) {
    const destination = join(target, name)
    const preserveExisting = !force && existsSync(destination)
    cpSync(join(skillsDir, name), destination, { recursive: true, force })
    console.log(`installed ${name} -> ${destination}${preserveExisting ? ' (kept existing files)' : ''}`)
  }
}

const [command = 'help', ...args] = process.argv.slice(2)
if (command === 'list') {
  for (const name of bundledSkills()) console.log(name)
} else if (command === 'install') {
  try {
    install(args)
  } catch (error) {
    console.error(`jsxu-skills: ${error.message}`)
    process.exitCode = 1
  }
} else if (['help', '--help', '-h'].includes(command)) {
  console.log(usage)
} else {
  console.error(`Unknown command ${JSON.stringify(command)}.\n${usage}`)
  process.exitCode = 1
}
