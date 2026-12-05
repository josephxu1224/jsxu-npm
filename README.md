# jsxu-npm

个人可复用的知识与配置沉淀，以 `@jsxu` 命名空间发布到 npm registry。

## Packages

| Package | 说明 | 引用方式 |
| --- | --- | --- |
| [`@jsxu/skills`](packages/skills) | Claude Code skills 沉淀 | `npx @jsxu/skills install` |
| [`@jsxu/design`](packages/design) | 设计系统（token 对齐 shadcn/ui，官方组件经 npm 集中分发） | `@jsxu/design/tailwindcss` · `@jsxu/design/components` · `@jsxu/design/icons` · `@jsxu/design/utils` |

## Apps（不发布，仅部署）

| App | 说明 |
| --- | --- |
| [`apps/design`](apps/design) | 设计系统预览站（tokens / components / icons 三 tab + 明暗切换），Vercel 自动部署 |

## 开发

```bash
pnpm install
pnpm dev          # 启动设计系统预览站（localhost:5173）
pnpm build        # 构建所有 @jsxu/* 包
pnpm typecheck
```

## 发布流程（changesets）

```bash
pnpm changeset          # 交互式记录本次变更（改了哪个包、semver 级别）
pnpm version            # 消费 changeset，更新版本号和 CHANGELOG
pnpm release            # 构建并发布有新版本的包到 npm
```

推到 GitHub 后，`.github/workflows/release.yml` 会在 main 分支自动开
"Version Packages" PR，合并即自动发布（需要在仓库 Secrets 配置 `NPM_TOKEN`）。

## 新增一个包

1. 在 `packages/<name>` 下创建，`name` 设为 `@jsxu/<name>`；
2. `publishConfig.access` 设为 `public`（scoped 包默认 private，不设会发布失败）；
3. 需要多入口时用 `exports` 子路径，而不是拆新包。
