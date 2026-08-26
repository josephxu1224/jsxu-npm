# @jsxu/design

设计系统单包多入口：tailwind 主题、icons、react 组件。

```bash
pnpm add @jsxu/design
```

## Tailwind 主题（Tailwind CSS v4）

在全局 css 中：

```css
@import "tailwindcss";
@import "@jsxu/design/tailwindcss";
```

之后即可使用两类 token：

**固定 token**（两种模式下相同）：

- 色阶：`bg-brand-50` ~ `bg-brand-950`
- 字体：`font-sans`、`font-mono`；圆角：`rounded-card`、`rounded-field`
- 阴影：`shadow-card`、`shadow-popover`
- 层级：`z-dropdown` < `z-sticky` < `z-overlay` < `z-modal` < `z-popover` < `z-tooltip`

**语义 token**（随明暗模式自动翻转）：

| 类别 | token |
| --- | --- |
| 页面/卡片 | `background` `foreground` `card` `card-foreground` |
| 浮层（tooltip/popover/dropdown/modal） | `popover` `popover-foreground` `overlay`（modal 遮罩） |
| 弱化 vs 交互高亮 | `muted` `muted-foreground`（静态弱化）· `accent` `accent-foreground` `accent-hover`（item hover/选中） |
| 线条/焦点 | `border` `input` `ring` |
| 交互主色（三态） | `primary` `primary-foreground` `primary-hover` `primary-active` |
| 次要色 | `secondary` `secondary-foreground` |
| 状态色 | `success` `warning` `danger` `danger-hover` `danger-active` |

**三态约定（混合策略）**：`primary` / `accent` / `danger` 用显式 token
（`hover:bg-primary-hover active:bg-primary-active`），亮色模式 hover 变深、
暗色模式 hover 变亮；其余低频场景用透明度兜底（`hover:bg-secondary/80`）。

### 明暗模式切换

采用 class 策略：给 `<html>` 加/去 `dark` class 即切换，`dark:` 变体也已重映射到该 class。

```ts
// 跟随系统偏好 + 支持手动覆盖（放在 <head> 内联执行避免闪烁）
const dark =
  localStorage.theme === 'dark' ||
  (!('theme' in localStorage) &&
    matchMedia('(prefers-color-scheme: dark)').matches)
document.documentElement.classList.toggle('dark', dark)
```

页面根节点建议使用语义 token 铺底：

```html
<body class="bg-background text-foreground">
```

## Icons

```tsx
import { ArrowRightIcon, CheckIcon } from '@jsxu/design/icons'

<ArrowRightIcon size={16} className="text-brand-600" />
```

## Utils

```tsx
import { cn } from '@jsxu/design/utils'

<div className={cn('p-4', isActive && 'bg-brand-50')} />
```

## Components

```tsx
import { Button, cn } from '@jsxu/design/components'

<Button variant="primary" size="md" loading>
  提交
</Button>
```

已提供组件：`Button`、`Switch`、`Tooltip`、`Popover`、`Modal`、`Dropdown`。
行为层基于 [radix-ui](https://www.radix-ui.com/primitives)（无障碍、焦点管理、
键盘导航、浮层定位），样式层全部使用本包语义 token，自动适配明暗模式。

```tsx
import {
  Switch,
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
  Popover, PopoverContent, PopoverTrigger,
  Modal, ModalContent, ModalDescription, ModalFooter,
  ModalHeader, ModalTitle, ModalTrigger,
  Dropdown, DropdownContent, DropdownItem,
  DropdownLabel, DropdownSeparator, DropdownTrigger,
} from '@jsxu/design/components'

// Switch：受控/非受控均可
<Switch defaultChecked onCheckedChange={(v) => console.log(v)} />

// Tooltip：应用外层包一次 TooltipProvider（统一 hover 延迟）
<TooltipProvider>
  <Tooltip>
    <TooltipTrigger asChild><Button variant="ghost">?</Button></TooltipTrigger>
    <TooltipContent>提示内容</TooltipContent>
  </Tooltip>
</TooltipProvider>

// Popover
<Popover>
  <PopoverTrigger asChild><Button>打开</Button></PopoverTrigger>
  <PopoverContent>任意内容</PopoverContent>
</Popover>

// Modal
<Modal>
  <ModalTrigger asChild><Button>删除</Button></ModalTrigger>
  <ModalContent>
    <ModalHeader>
      <ModalTitle>确认删除？</ModalTitle>
      <ModalDescription>此操作不可撤销。</ModalDescription>
    </ModalHeader>
    <ModalFooter>
      <ModalClose asChild><Button variant="ghost">取消</Button></ModalClose>
      <Button variant="danger">删除</Button>
    </ModalFooter>
  </ModalContent>
</Modal>

// Dropdown
<Dropdown>
  <DropdownTrigger asChild><Button variant="secondary">菜单</Button></DropdownTrigger>
  <DropdownContent>
    <DropdownLabel>我的账户</DropdownLabel>
    <DropdownItem onSelect={() => {}}>个人设置</DropdownItem>
    <DropdownSeparator />
    <DropdownItem disabled>退出登录</DropdownItem>
  </DropdownContent>
</Dropdown>
```

组件使用 tailwind 类名实现，消费方需让 Tailwind 扫描到本包源码
（Tailwind v4 中在 css 里加一行）：

```css
@source "../node_modules/@jsxu/design";
```
