#!/usr/bin/env node
import { cpSync, existsSync, mkdirSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const skillsDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'skills')
const defaultDirectory = '.agent/skills'
const platforms = new Map([
  ['claude-code', { label: 'Claude Code', project: '.claude/skills' }],
  ['codex', { label: 'Codex', project: '.agents/skills' }],
  ['antigravity', { label: 'Antigravity', project: '.agents/skills', personal: '.gemini/config/skills' }],
  ['cursor', { label: 'Cursor', project: '.cursor/skills' }],
  ['copilot', { label: 'GitHub Copilot', project: '.github/skills', personal: '.copilot/skills' }],
])
const aliases = new Map([
  ['claude', 'claude-code'],
  ['anti', 'antigravity'],
  ['github-copilot', 'copilot'],
])
const platformNames = [...platforms.keys()].join(', ')
const usage = `Usage: jsxu-skills list | install [--platform <name>] [--global] [--force]

Install prompts for a platform in an interactive terminal unless --platform is supplied.
Default directory: ${defaultDirectory}
Platforms: ${platformNames}
Aliases: claude, anti, github-copilot`

function bundledSkills() {
  return readdirSync(skillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(skillsDir, entry.name, 'SKILL.md')))
    .map((entry) => entry.name)
}

async function choosePlatform(global) {
  const options = [...platforms]
  const terminal = createInterface({ input: process.stdin, output: process.stdout })
  terminal.on('SIGINT', () => {
    process.exitCode = 130
    terminal.close()
  })

  const defaultPath = global ? `~/${defaultDirectory}` : defaultDirectory
  try {
    console.log('Select an agent platform')
    for (const [index, [, platform]] of options.entries()) {
      console.log(`  ${index + 1}. ${platform.label}`)
    }
    terminal.setPrompt(`Choose 1–${options.length}, or press Enter for ${defaultPath} > `)
    terminal.prompt()

    for await (const line of terminal) {
      const answer = line.trim()
      if (!answer) return undefined

      const option = options[Number(answer) - 1]
      if (option) return option[0]

      console.log(`Enter a number from 1 to ${options.length}, or press Enter for the default.`)
      terminal.prompt()
    }
  } finally {
    terminal.close()
  }
  return null
}

async function install(args) {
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

  const selected = values.platform === undefined && process.stdin.isTTY && process.stdout.isTTY
    ? await choosePlatform(values.global)
    : values.platform
  if (selected === null) return

  const selection = selected?.trim().toLowerCase().replace(/\s+/g, '-')
  const directories = selection === undefined
    ? { project: defaultDirectory }
    : platforms.get(aliases.get(selection) ?? selection)
  if (!directories) {
    throw new Error(`Unknown platform ${JSON.stringify(selected)}. Choose one of: ${platformNames}.`)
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
    await install(args)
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
