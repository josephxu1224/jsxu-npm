---
name: jsxu-design-usage
description: "@jsxu/design usage guidance — how to install, configure and use the @jsxu/design design system (tailwind theme, icons, components, utils). Use when setting up @jsxu/design in a project, writing UI with its tokens/components, or implementing light/dark mode with it."
---

# @jsxu/design Usage Guidance

`@jsxu/design` 是单包多入口的设计系统，四个入口按需引用：

| 入口 | 内容 |
| --- | --- |
| `@jsxu/design/tailwindcss` | Tailwind v4 主题 CSS（token + 明暗模式） |
| `@jsxu/design/components` | React 组件：Button / Switch / Tooltip / Popover / Modal / Dropdown |
| `@jsxu/design/icons` | SVG 图标组件 + `createIcon` 工厂 |
| `@jsxu/design/utils` | `cn`（clsx + tailwind-merge） |

## 接入流程（新项目三步）

1. 安装（react / react-dom / tailwindcss>=4 是 peer，需项目自备）：

```bash
pnpm add @jsxu/design
```

2. 全局 CSS 中引入主题，并让 Tailwind 扫描本包（顺序固定）：

```css
@import "tailwindcss";
@import "@jsxu/design/tailwindcss";
@source "../node_modules/@jsxu/design";
```

3. 页面根节点用语义 token 铺底：

```html
<body class="bg-background text-foreground">
```

## 明暗模式

class 策略：`<html>` 上加/去 `dark` class 即切换（`dark:` 变体已重映射到该 class）。
跟随系统 + 手动覆盖的防闪烁脚本，内联在 `<head>` 里执行：

```js
const dark =
  localStorage.theme === 'dark' ||
  (!('theme' in localStorage) &&
    matchMedia('(prefers-color-scheme: dark)').matches)
document.documentElement.classList.toggle('dark', dark)
```

## Token 使用规则

写 UI 时按以下优先级选 token：

1. **优先语义 token**（自动适配明暗）：`background/foreground`、`card`、
   `popover`、`muted`、`border/input/ring`、`primary`、`secondary`、
   `success/warning/danger`。
2. **交互三态（混合策略）**：`primary/accent/danger` 用显式 token——
   `hover:bg-primary-hover active:bg-primary-active`；其余低频场景用
   透明度兜底 `hover:bg-x/80`。不要对 primary/danger 用 `/90` 透明度做 hover。
3. **`muted` vs `accent`**：`muted` 只做静态弱化背景/文字；列表项、菜单项的
   hover/选中一律用 `accent` + `accent-foreground`，按下用 `accent-hover`。
4. **浮层组件套路**：表面 `bg-popover text-popover-foreground shadow-popover`；
   遮罩 `bg-overlay`；层级用 z token——`z-dropdown < z-sticky < z-overlay <
   z-modal < z-popover < z-tooltip`，禁止手写 `z-[999]`。
5. **`brand-*` 色阶**是固定 token，不随模式翻转；用它时必须自己配 `dark:` 变体。
   仅在语义 token 不够表达时使用。
6. 圆角用 `rounded-card`（容器）/ `rounded-field`（输入类）；阴影用
   `shadow-card` / `shadow-popover`。

## 组件使用要点

- 组件是 client 组件（构建产物已带 `"use client"`），Next.js App Router 直接用。
- **Tooltip** 必须在应用外层包一次 `<TooltipProvider>`（统一 hover 延迟）。
- 触发器包自定义元素时用 `asChild`：`<ModalTrigger asChild><Button>…</Button></ModalTrigger>`。
- **Modal** 结构：`Modal > ModalTrigger + ModalContent > (ModalHeader > ModalTitle +
  ModalDescription) + ModalFooter`；`ModalClose asChild` 做取消按钮。
- **Dropdown** 条目用 `onSelect` 而不是 `onClick`；`DropdownLabel` 分组标题、
  `DropdownSeparator` 分隔线。
- **Switch** 受控用 `checked + onCheckedChange`，非受控用 `defaultChecked`。
- 覆盖样式一律通过 `className` 传入（内部用 `cn` 合并，同名冲突以调用方为准）。

## 常见坑

- 忘记 `@source` 会导致组件内部类名不生成——样式全丢时先查这行。
- 新增语义 token 时要同时改三处：`:root`、`.dark`、`@theme inline` 映射，
  缺 `@theme inline` 行则工具类不生成，缺 `.dark` 行则暗色模式错色。
- 本地 `file:` 链接调试报 `Invalid hook call` 是双 React 假象，
  用 `pnpm pack` 产物验证；真实 npm 安装不会发生。
