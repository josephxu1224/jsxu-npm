---
name: jsxu-design-usage
description: "@jsxu/design usage guidance — how to install, configure and use the @jsxu/design design system (shadcn-aligned tailwind theme, official shadcn components via npm, icons, utils). Use when setting up @jsxu/design in a project, writing UI with its tokens/components, or implementing light/dark mode with it."
---

# @jsxu/design Usage Guidance

`@jsxu/design` 是单包多入口的设计系统。**token 契约与色值对齐 shadcn/ui**
（preset: radix-maia），**组件就是官方 shadcn 组件**（经本包收编、npm 分发），
API 与 shadcn 官方文档完全一致。

| 入口 | 内容 |
| --- | --- |
| `@jsxu/design/tailwindcss` | Tailwind v4 主题（shadcn 契约 + @jsxu 扩展） |
| `@jsxu/design/components` | Button / Switch / Tooltip / Popover / Dialog / DropdownMenu |
| `@jsxu/design/icons` | SVG 图标组件 + `createIcon` 工厂 |
| `@jsxu/design/utils` | `cn`（clsx + tailwind-merge） |

## 接入流程（新项目三步）

1. 安装（React 组件要求 `react` 和 `react-dom` 19.x，主题要求 Tailwind CSS v4）：

```bash
pnpm add @jsxu/design
```

2. 全局 CSS 三行（顺序固定；动画库与 shadcn 基础层已由主题内部引入，无需另装）：

```css
@import "tailwindcss";
@import "@jsxu/design/tailwindcss";
@source "../node_modules/@jsxu/design";
```

3. 页面根节点铺底：`<body class="bg-background text-foreground">`。

**不要**在消费项目里跑 `shadcn init/add`——组件统一从
`@jsxu/design/components` import，升级走 npm 版本。

## 明暗模式

class 策略：`<html>` 上加/去 `dark` class（`dark:` 变体已重映射到该 class）。
防闪烁脚本内联在 `<head>`：

```js
const dark =
  localStorage.theme === 'dark' ||
  (!('theme' in localStorage) &&
    matchMedia('(prefers-color-scheme: dark)').matches)
document.documentElement.classList.toggle('dark', dark)
```

## Token 使用规则

主题文件是 `shadcn init` 输出的原样镜像，token 集与官方完全一致、无自定义扩展。

1. **用 shadcn 契约 token**（自动适配明暗）：`background/foreground`、
   `card`、`popover`、`primary`、`secondary`、`muted`、`accent`、
   `destructive`（注意：不是 danger）、`border/input/ring`、`chart-1..5`、
   `sidebar-*`。
2. **hover/active 用官方透明度约定**：`hover:bg-primary/80`、
   `hover:bg-destructive/20` 等；没有 `-hover`/`-active` 后缀 token。
3. **圆角**：单一 `--radius` 派生，用 `rounded-sm/md/lg/xl/2xl/4xl`；
   不要写死 px。阴影、z-index 用 Tailwind 默认档位（`shadow-sm`、`z-50` 等）。
4. `muted` 做静态弱化，`accent` 做交互 hover/选中背景。

## 组件使用要点

- API 同 shadcn 官方文档；组件已带 `"use client"`，Next.js App Router 直接用。
- **Tooltip** 必须在应用外层包一次 `<TooltipProvider>`。
- 触发器包自定义元素用 `asChild`：`<DialogTrigger asChild><Button>…</Button></DialogTrigger>`。
- **Dialog** 结构：`Dialog > DialogTrigger + DialogContent > (DialogHeader >
  DialogTitle + DialogDescription) + DialogFooter`；`DialogClose asChild` 做取消。
- **DropdownMenu** 条目用 `onSelect`；`DropdownMenuLabel` 分组、
  `DropdownMenuSeparator` 分隔、`DropdownMenuShortcut` 快捷键提示。
- **Switch** 受控 `checked + onCheckedChange`，非受控 `defaultChecked`。
- 覆盖样式通过 `className`（内部 `cn` 合并，调用方优先）。

## 维护本包（仅在 jsxu-npm 仓库内）

组件源码在 `packages/design/src/components/ui/`，由 shadcn CLI 管理：
`pnpm dlx shadcn diff` 看上游差异，`add <name> --overwrite` 同步更新，
`add <name>` 新增（记得在 `src/components/index.ts` 补 `export *`），
然后 changeset 发版。

## 常见坑

- 忘记 `@source` 会导致组件类名不生成——样式全丢先查这行。
- 老 token 名已废弃：`danger`→`destructive`，`rounded-card/field`→
  `rounded-xl/md`；`primary-hover` 三态、`brand-*`、`success`/`warning`、
  `shadow-card`、`z-modal` 等自定义 token 均已移除，主题与官方一致。
- 本地 `file:` 链接调试报 `Invalid hook call` 是双 React 假象，
  用 `pnpm pack` 产物验证；真实 npm 安装不会发生。
