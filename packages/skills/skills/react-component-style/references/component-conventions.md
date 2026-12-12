# React TSX 组件约定

## 文件结构

无明确规则时，可按 imports、props 类型、组件实现、组件导出组织文件。组件名加 `Props` 便于多组件文件阅读和跨文件搜索。外部需要引用的类型和组件才加入公开导出。局部子件可与主组件共置，独立复用后再抽文件。

```tsx
import type { ReactNode } from 'react'

type PanelFrameProps = {
  children: ReactNode
  className?: string
}

function PanelFrame(props: PanelFrameProps) {
  const { children, className } = props
  return <div className={className}>{children}</div>
}

export { PanelFrame }
```

项目明确采用默认导出时，可将最后一行替换成 `export default PanelFrame`。若同一项目约定主组件统一 memo，则使用 `export default memo(PanelFrame)` 并导入 `memo`。沿用仓库已有的编译器和性能策略。内联 JSX、对象或回调等 props 每次都变时，浅比较可能达不到预期收益。

派生原生属性时可用命名类型合并或遮蔽字段。例如 `type ActionProps = Omit<ComponentProps<'button'>, 'onClick'> & { onAction: () => void }`。项目统一使用 `Props` 或共享类型时沿用原约定。明确受控值、默认值和事件语义。包装可聚焦组件时，核对目标 React 版本和组件组合的 DOM ref 契约。

## 条件渲染

优先遵循项目约定。以下是缺少明确约定时的可选写法。

- 顶层特殊情况可提前返回，保持每次渲染的 Hook 调用顺序一致。可选分支可用布尔条件，例如 `errors.length > 0 && <ErrorHint />`。
- 互斥变体可用映射表、提前返回或 `switch`。对开放输入提供实际可用的兜底，封闭的 TypeScript 联合类型可用穷尽性检查保护新增分支。
- 多分支影响可读性时，可提取接收明确输入的子组件。复杂纯计算可提取为具名函数，便于独立测试。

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
  }
}
```

这里的视图组件和 `PanelBodyProps` 来自当前实现，状态假定是封闭的可辨识联合。运行时输入可超出联合时，应在边界校验或提供兜底分支。

## 包装组件的透传契约

示例适用于项目通过 `forwardRef` 转发原生按钮 ref 的写法。按目标仓库声明的 React 支持范围选择入口。已有包装组件应保持原有默认行为和事件顺序。

```tsx
import { forwardRef, type ComponentPropsWithoutRef } from 'react'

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

export { ActionButton }
```

此例将原生属性和 ARIA 属性透传给实际按钮，先执行调用方的事件，并保留 `preventDefault()` 的取消语义。替换现有包装组件时，按原契约决定默认 `type`、事件合并顺序、禁用行为及 ref 的目标元素。在项目当前环境验证受影响的行为。仅当公共组件声明支持多个 React 版本且改动涉及版本兼容性时，再覆盖最低支持版本，例如验证 ref 转发与聚焦。涉及 slot 或触发器组合时，再测对应交互链路。

## 迁移检查

- 对组件名、当前 import 路径和 re-export 分别搜索。检查 Storybook、文档示例、懒加载入口和测试 mock。
- 默认与具名导出的转换应更新直接 import 和 barrel。公开包消费者无法一起迁移时，保留兼容导出或按项目流程处理 API 变更。
- 核对默认 props、事件、ref 转发、ARIA 属性、禁用态和 Hook 顺序。使用目标仓库的类型检查、组件测试和相关构建验证。
