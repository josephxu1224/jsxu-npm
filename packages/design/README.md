# @jsxu/design

设计系统单包多入口。**token 契约与色值对齐 [shadcn/ui](https://ui.shadcn.com)**
（preset: radix-maia, base: radix），**组件是官方 shadcn 组件**——通过
`pnpm dlx shadcn add` 收编进本包、经 npm 集中分发，消费项目零生成、零配置。

```bash
pnpm add @jsxu/design
```

| 入口 | 内容 |
| --- | --- |
| `@jsxu/design/tailwindcss` | Tailwind v4 主题（shadcn 契约 + @jsxu 扩展） |
| `@jsxu/design/components` | 官方组件：Button / Switch / Tooltip / Popover / Dialog / DropdownMenu |
| `@jsxu/design/icons` | SVG 图标组件 + `createIcon` 工厂 |
| `@jsxu/design/utils` | `cn`（clsx + tailwind-merge） |

React 组件要求 `react` 和 `react-dom` 版本均为 19.x。

## Tailwind 主题（Tailwind CSS v4）

在全局 css 中（三行）：

```css
@import "tailwindcss";
@import "@jsxu/design/tailwindcss";
@source "../node_modules/@jsxu/design";
```

主题文件是 `shadcn init` 输出的**原样镜像**（不要手改 token 值，升级时用
CLI 重新生成），内部已引入 `tw-animate-css`、`shadcn/tailwind.css`
（官方动画与 `data-open`/`data-checked` 等变体）和 Inter 字体，无需另装。

**token**（随明暗模式翻转）：`background/foreground`、`card`、
`popover`、`primary`、`secondary`、`muted`、`accent`、`destructive`、
`border/input/ring`、`chart-1..5`、`sidebar-*`；圆角为单一 `--radius`
派生 `rounded-sm` ~ `rounded-4xl`。hover/active 遵循官方约定：透明度修饰
（如 `hover:bg-primary/80`）。

### 明暗模式

class 策略：`<html>` 加/去 `dark` class（`dark:` 变体已重映射）。防闪烁脚本：

```js
const dark =
  localStorage.theme === 'dark' ||
  (!('theme' in localStorage) &&
    matchMedia('(prefers-color-scheme: dark)').matches)
document.documentElement.classList.toggle('dark', dark)
```

## Components

```tsx
import {
  Button,
  Switch,
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
  Popover, PopoverContent, PopoverTrigger,
  Dialog, DialogClose, DialogContent, DialogDescription,
  DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@jsxu/design/components'
```

API 与 [shadcn/ui 官方文档](https://ui.shadcn.com/docs/components)完全一致
（Button variants: `default/secondary/outline/ghost/destructive/link`；
Tooltip 需外层 `TooltipProvider`；触发器包自定义元素用 `asChild`）。

### 维护流程（同步官方上游）

组件源码在 `src/components/ui/`，由 shadcn CLI 管理：

```bash
cd packages/design
pnpm dlx shadcn@latest diff                    # 查看与官方最新版的差异
pnpm dlx shadcn@latest add <name> --overwrite  # 拉取官方更新
pnpm dlx shadcn@latest add <name>              # 新增官方组件（记得在 src/components/index.ts 补导出）
```

改完 `pnpm changeset` 发版，所有消费项目升级即得。
