# React TSX 组件约定

## 文件结构

优先遵循目标仓库和同类模块的写法。以下示例采用默认规范，依次组织导入、各组件的 props 类型和实现、文件末尾的组件导出。只在当前功能使用的子组件可就近定义。

| 用途 | 默认命名与导出 |
| --- | --- |
| 单文件主组件 | `PanelFrame.tsx` 定义 `function PanelFrame`，末尾写 `export default memo(PanelFrame)` |
| 独立业务目录 | `TaskList/index.tsx` 定义与目录同名的 `TaskList`，末尾写 `export default memo(TaskList)` |
| 同文件其他组件 | 外部需要的组件在主组件导出后集中具名导出，私有组件留在文件内 |
| Hook、工具函数及常量 | 例如 `useTaskList.ts`、`buildRowMenu.ts`，可在定义处具名导出 |
| 事件 | 回调 props 如 `onSelect`，内部处理函数如 `handleSelect` |

### 单文件主组件

```tsx
import { memo, type ReactNode } from 'react'

type PanelFrameProps = {
  children: ReactNode
  className?: string
}

function PanelFrame(props: PanelFrameProps) {
  const { children, className } = props
  return <div className={className}>{children}</div>
}

export default memo(PanelFrame)
```

### 同文件有多个组件

以下文件通过主组件组合内容，外部可自行选择标题和操作区。仅内部使用的 `PanelBorder` 保持私有。

```tsx
import { memo, type ReactNode } from 'react'

type PanelProps = { children: ReactNode }

function Panel(props: PanelProps) {
  const { children } = props
  return <section><PanelBorder />{children}</section>
}

function PanelBorder() {
  return <div aria-hidden="true" className="panel-border" />
}

type PanelTitleProps = { children: ReactNode }

function PanelTitle(props: PanelTitleProps) {
  const { children } = props
  return <h2>{children}</h2>
}

type PanelActionsProps = { children: ReactNode }

function PanelActions(props: PanelActionsProps) {
  const { children } = props
  return <footer>{children}</footer>
}

export default memo(Panel)
export { PanelTitle, PanelActions }
```

调用方用 `import Panel, { PanelTitle, PanelActions } from './Panel'`。同文件子组件保留原函数，不额外套 `memo`。若将 `PanelTitle` 拆成独立文件，其文件末尾默认写 `export default memo(PanelTitle)`。原模块可用 `export { default as PanelTitle } from './PanelTitle'` 保留具名入口，移除原来的同名导出，避免重复包装或重复导出。

### 适用边界

- 主组件默认统一使用 `memo`，无需逐个证明性能收益。内联 JSX、对象或回调可能影响浅比较收益。仓库已明确采用其他编译器或优化策略时沿用其约定。已经使用 `memo` 的组件避免重复包裹，保留原有 ref 转发和其他必要包装。聚合或转发模块直接复用原导出。
- 已有公开具名导出、泛型推导、静态成员或 ref 契约时，先核对真实消费者。若套用模板会损失这些能力，保留现有实现并说明原因。只有对等具名导出的模块无需人为指定主组件。
- 在每个组件上方定义带组件名前缀的 props 类型。默认值在函数体首行解构时设置，例如 `const { title, variant = 'panel' } = props`。仅原样透传的包装可直接用 `<PanelFrame {...props} />`。

派生原生属性时可用命名类型合并或遮蔽字段。例如 `type ActionProps = Omit<ComponentProps<'button'>, 'onClick'> & { onAction: () => void }`。项目统一使用 `Props` 或共享类型时沿用原约定。明确受控值、默认值和事件语义。包装可聚焦组件时，核对目标 React 版本和组件组合的 DOM ref 契约。

## 条件渲染

优先遵循项目约定。缺少明确约定时使用以下规则。

- 顶层特殊情况可提前返回，保持每次渲染的 Hook 调用顺序一致。可选分支可用布尔条件，例如 `errors.length > 0 && <ErrorHint />`。
- 按种类分发时，`switch` 的每个 `case` 直接返回，并写 `default`。无内容可显示时返回 `null`，有明确错误或兜底视图时沿用原行为。辅助函数返回适用的兜底值。
- JSX 树中间的复杂分支可拆为具名渲染子组件。简单且互斥的两支可分别用 `editing && <Editor />` 和 `!editing && <Summary />`。三元仅用于单层、两支各一行的简单值，如类名或文案键。
- 多分支计算提取为组件外的具名函数，用提前返回或 `switch`，避免嵌套三元和立即执行的箭头函数。

```tsx
function PanelBody(props: PanelBodyProps) {
  const { state } = props
  switch (state.kind) {
    case 'loading':
      return <LoadingView />
    case 'error':
      return <ErrorView message={state.message} />
    case 'ready':
      return <PanelContent items={state.items} />
    default:
      return null
  }
}
```

这里的 `PanelBody` 是私有子组件，视图组件和 `PanelBodyProps` 来自当前实现。封闭联合可结合项目已有的穷尽性检查，开放输入还需沿用运行时校验和兜底策略。

## 包装组件的透传契约

示例适用于项目通过 `forwardRef` 转发原生按钮 ref 的写法。按目标仓库声明的 React 支持范围选择入口。已有包装组件应保持原有默认行为和事件顺序。

```tsx
import { forwardRef, memo, type ComponentPropsWithoutRef } from 'react'

type ActionButtonProps = ComponentPropsWithoutRef<'button'> & {
  onAction?: () => void
}

const ActionButton = forwardRef<HTMLButtonElement, ActionButtonProps>(
  function ActionButton(props, ref) {
    const { onAction, onClick, type = 'button', ...buttonProps } = props

    return (
      <button
        {...buttonProps}
        ref={ref}
        type={type}
        onClick={(event) => {
          onClick?.(event)
          if (!event.defaultPrevented) onAction?.()
        }}
      />
    )
  },
)

export default memo(ActionButton)
```

此例将原生属性和 ARIA 属性透传给实际按钮，先执行调用方的事件，并保留 `preventDefault()` 的取消语义。替换现有包装组件时，按原契约决定默认 `type`、事件合并顺序、禁用行为及 ref 的目标元素。在项目当前环境验证受影响的行为。仅当公共组件声明支持多个 React 版本且改动涉及版本兼容性时，再覆盖最低支持版本，例如验证 ref 转发与聚焦。涉及 slot 或触发器组合时，再测对应交互链路。

## 迁移检查

- 对组件名、当前 import 路径和 re-export 分别搜索。检查 Storybook、文档示例、懒加载入口和测试 mock。
- 纯重构先用原调用方式验证。明确迁移导出时，同步直接导入和聚合入口。例如将 `import { Panel, PanelTitle } from './Panel'` 改为 `import Panel, { PanelTitle } from './Panel'`，其余公开组件仍走具名导入。公开包消费者无法一起迁移时，保留兼容导出或按项目流程处理 API 变更。
- 核对默认 props、事件、ref 转发、ARIA 属性、禁用态和 Hook 顺序。使用目标仓库的类型检查、组件测试和相关构建验证。
