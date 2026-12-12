# 同一个任务列表的三种拆分粒度

按当前功能选择最接近的案例。三个案例各自描述已有行为，文件名仅作示意。目录树展示功能内部，外部调用方继续使用原公开入口。

## 简单列表：保留单文件

已有页面加载器提供只读任务，用户点击一行打开详情。列表只判断空态、渲染标题并调用页面传入的打开动作。

```text
TaskList.tsx
```

**取舍。** 加载和导航都已有负责人。若行内标题难读，可先在同文件提取具名行视图，保留原按钮、可访问名称和回调。直接从入口就能看出数据来源和点击去向时即可停止，无需新增 Store、查询 Hook 或目录。

**验证。** 对比空列表和有数据时的展示。用键盘打开第二项，核对原回调只收到一次该项 ID。列表继续消费加载器结果，没有新增请求。

## 中等复杂度：分离行视图与菜单计算

原组件按范围读取分页结果，行菜单根据任务状态和允许的操作生成。用户提交“完成”后先看到进行中，服务确认后才改变完成状态。查询、操作和大量行 JSX 混在一起，修改菜单规则时很难看出哪些逻辑会触发请求。

**保留无后缀导入。** 假设原调用方使用 `import TaskList from './TaskList'`，仓库的构建和测试都支持目录入口。将原文件移入同名目录后，按仓库惯例用 `index.ts` 保留默认导出和原有的 props 类型。

```text
TaskList/
├── index.ts           # 保留原公开入口
├── TaskList.tsx       # 组合列表、空态、分页和行操作
├── useTaskList.ts     # 沿用当前范围的查询、完成操作与反馈
├── buildRowMenu.ts    # 根据任务状态和允许的操作返回菜单项
└── TaskRow.tsx        # 显示行和菜单，触发传入的动作
```

```ts
// TaskList/index.ts
export { default } from './TaskList'
export type { TaskListProps } from './TaskList'
```

验证原有直接导入和类型导入仍可使用。若原来还通过 `import('./TaskList')` 懒加载，确认加载结果仍提供同一个默认组件。已有公共入口能覆盖这些调用时，沿用原入口即可。

**取舍。** 先提取纯菜单计算与行视图，再把原有列表逻辑收进 Hook，仍在列表入口调用。Hook 可返回行数据、分页信息、提交状态、重试和完成动作。菜单项只描述可用操作，选择菜单项时由原操作入口提交。下面展示单行的连接方式，省略原有加载和分页分支。

```tsx
// TaskList 内部，scope 由调用方传入
const { rows, pendingIds, complete } = useTaskList(scope)
const taskRows = rows.map((row) => (
  <TaskRow
    key={row.id}
    title={row.title}
    items={buildRowMenu(row.status, row.allowedActions)}
    pending={pendingIds.has(row.id)}
    onComplete={() => complete(row.id)}
  />
))
```

**停止与验证。** 行视图只需值和回调，菜单规则可以独立测试。分页仍是简单透传时留在入口。核对切页返回时的缓存表现、不同任务的菜单项和重复点击行为。延迟成功回执，确认行仍按原时机更新。模拟失败，核对原反馈和重试路径，保留原先的确认策略。

## 复杂列表：按独立流程组织业务块

筛选条件由 URL 管理，页面预加载列表和部分详情。跨页选择已有共享状态，批量提交由独立于弹窗的命令处理。原命令会乐观更新，关闭弹窗后继续提交，并按每项结果恢复失败项。行操作、筛选和批量确认各有交互与失败流程，单个入口已难以追踪它们的生命周期。

**保留显式文件入口。** 本例仓库将 TSX 编译为 JavaScript，调用方使用 `import { TaskList } from './TaskList.js'`。保留原位置的 `TaskList.tsx` 转发具名导出，目录内的同名文件负责组合。这里的扩展名和导出形式沿用本例仓库的约定。

```text
TaskList.tsx               # 原路径，保留具名导出
TaskList/
├── TaskList.tsx           # 组合实现
├── TaskToolbar/
│   ├── TaskToolbar.tsx
│   └── useTaskFilters.ts
├── TaskRow/
│   ├── TaskRow.tsx
│   ├── TaskRowView.tsx
│   └── buildRowMenu.ts
├── TaskBulkActions/
│   ├── TaskBulkActions.tsx
│   └── useBulkActions.ts
└── TaskDialogs/
    ├── TaskDialogs.tsx
    └── useTaskDialogs.ts
```

```ts
// TaskList.tsx
export { TaskList } from './TaskList/TaskList.js'
export type { TaskListProps } from './TaskList/TaskList.js'
```

从原路径验证具名组件和类型导入，并加载构建产物确认转发目标正确。若原文件仍适合负责组合，也可只将内部业务块移入目录，省去转发层。

**取舍。** 入口组合业务块并保留列表订阅。先拆行视图和菜单，再拆筛选和批量操作，最后核对弹窗切换与提交中的卸载行为。

| 业务块 | 保留的数据来源与操作边界 | 验证动作 |
| --- | --- | --- |
| 筛选工具栏 | Hook 管理输入和应用动作，已提交的筛选仍来自 URL | 输入后提交，再用浏览器后退，核对查询参数、请求时机和输入恢复 |
| 任务行 | 业务行从已有共享入口读取选中状态，视图接收值和回调。行菜单就近计算 | 跨页勾选再返回，核对行和工具栏计数一致，未增加逐行远端请求 |
| 批量操作 | Hook 调用已有命令并暴露提交状态和反馈。命令继续负责防重、乐观更新与恢复 | 延迟回执并关闭确认弹窗。成功时结果仍生效，失败时只走原恢复路径，已成功项保持原结果 |
| 对话框 | 保留原打开条件与焦点管理。预加载仍在页面，按需详情沿用原订阅时机 | 对比打开前后的请求，切换任务后关闭，核对详情内容、退订和焦点回到触发位置 |

**停止条件。** 从入口可定位各条流程，共享状态仍有明确所有者，视图可独立阅读且回归结果一致。若某个项目只用一个简单确认框，可直接放在批量操作区，保留原有提交生命周期。
