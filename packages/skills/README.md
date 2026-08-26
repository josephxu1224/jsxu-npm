# @jsxu/skills

沉淀的 Claude Code skills，通过 npm 分发。

## 用法

安装到当前项目（`.claude/skills/`）：

```bash
npx @jsxu/skills install
```

安装到全局（`~/.claude/skills/`）：

```bash
npx @jsxu/skills install --global
```

查看包含哪些 skills：

```bash
npx @jsxu/skills list
```

## 新增 skill

在 `skills/<skill-name>/SKILL.md` 下新建，frontmatter 必须包含
`name` 和 `description`，即会被 CLI 自动收录。
