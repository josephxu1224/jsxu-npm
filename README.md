# jsxu-npm

个人可复用的知识与配置沉淀，以 `@jsxu` 命名空间发布到 npm registry。

## Packages

| Package | 说明 | 引用方式 |
| --- | --- | --- |
| [`@jsxu/skills`](packages/skills) | Claude Code skills 沉淀 | `npx jsxu-skills install` |
| [`@jsxu/design`](packages/design) | 设计系统（一个包，三个子路径入口） | `@jsxu/design/tailwindcss` · `@jsxu/design/icons` · `@jsxu/design/components` |

## 开发

```bash
pnpm install
pnpm build        # 构建所有包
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
