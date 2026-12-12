# @jsxu/skills

通过 npm 分发可复用的 Agent Skills。

## 安装

在终端运行 `install` 后，输入编号选择平台。直接回车会安装到当前目录的 `.agent/skills/`。使用 `--global` 时，回车会安装到 `~/.agent/skills/`。

```bash
npx @jsxu/skills install
```

脚本可以传入 `--platform`，直接安装到指定平台的目录。加 `--global` 使用该平台的个人技能目录。非交互环境省略 `--platform` 时会直接使用默认目录。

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

## 前端技能

| 技能 | 用途 |
| --- | --- |
| `frontend-architecture-design` | 按项目复杂度设计前端目录、功能模块、跨页复用和数据归属 |
| `react-component-style` | 按仓库约定编写、修改和评审 React TSX 组件 |
| `redux-store-feature` | 设计 Redux Toolkit feature、选择器、查询缓存和会话清理 |
| `split-feature-component` | 拆分复杂 React 功能，保留交互与对外契约 |
| `page-i18n-translate` | 按项目语言资源组织页面文案并验证切换语言 |
| `figma-to-next-ui` | 根据用户指定的设计还原页面，映射仓库组件和 token |
| `collect-figma-icon` | 比对并整理现有库缺失的 Figma 图标 |
| `ui-prototype-exploration` | 复用仓库设计系统搭建可操作原型 |

技能优先遵循使用方仓库的设计系统、组件库和开发约定。带有 `references/` 的技能在各自目录内提供可选示例和实现参考。

## 新增 skill

在 `skills/<skill-name>/SKILL.md` 下新建文件，frontmatter 包含 `name` 和 `description`，CLI 会自动收录。
