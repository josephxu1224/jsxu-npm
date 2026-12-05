# @jsxu/skills

通过 npm 分发可复用的 Agent Skills。

## 安装

默认安装到当前目录的 `.agent/skills/`。使用 `--global` 时，默认安装到 `~/.agent/skills/`。

```bash
npx @jsxu/skills install
```

用 `--platform` 选择 Agent 平台。加 `--global` 使用该平台的个人技能目录。

```bash
npx @jsxu/skills install --platform claude-code
npx @jsxu/skills install --platform codex --global
```

| 平台 | `--platform` | 项目目录 | 个人目录 |
| --- | --- | --- | --- |
| Claude Code | `claude-code`（也可用 `claude`） | `.claude/skills/` | `~/.claude/skills/` |
| Codex | `codex` | `.agents/skills/` | `~/.agents/skills/` |
| Antigravity | `antigravity`（也可用 `anti`） | `.agents/skills/` | `~/.gemini/config/skills/` |
| Cursor | `cursor` | `.cursor/skills/` | `~/.cursor/skills/` |
| GitHub Copilot | `copilot`（也可用 `github-copilot`） | `.github/skills/` | `~/.copilot/skills/` |

原来使用默认路径安装到 Claude Code 的项目，现在可指定 `--platform claude-code` 继续使用相同目录。

安装会保留已有文件，并补齐缺失文件。用 `--force` 覆盖同名文件。

```bash
npx @jsxu/skills install --platform claude-code --force
npx @jsxu/skills list
npx @jsxu/skills help
```

## 新增 skill

在 `skills/<skill-name>/SKILL.md` 下新建文件，frontmatter 包含 `name` 和 `description`，CLI 会自动收录。
