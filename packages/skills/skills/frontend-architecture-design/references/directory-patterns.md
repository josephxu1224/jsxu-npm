# 小型与大型项目目录示例

以下用任务管理应用展示同一功能如何演进。按当前需求选取文件，目录深度取决于职责和依赖关系。

## 小型应用：单一外壳和简单路由

任务页显示当前用户的任务，帮助页只展示静态内容。任务数据仅在列表挂载期间使用。

```text
src/
├── main.tsx                     # 挂载根组件
├── App.tsx                      # 组合路由和布局
├── routes.ts                    # 路径、页面映射和链接生成
├── layout.tsx                   # 共用页头、导航和内容插槽
├── pages/
│   ├── TasksPage.tsx            # 标题、操作区和任务列表的位置
│   └── HelpPage.tsx             # 直接组合静态内容
├── containers/
│   └── TaskList.tsx             # 读取列表、处理完成操作和失败反馈
├── components/
│   └── EmptyState.tsx           # 从调用方接收文案与操作
└── services/
    └── tasks.ts                 # listTasks、setTaskCompleted
```

这个例子假设项目没有统一状态层，由现有加载器或功能内的数据模块调用 `services/tasks.ts`，`containers/TaskList.tsx` 消费其结果。若仓库统一由 Store 管理请求，即使只有一个页面使用，也沿用该入口。只有一个静态入口时，布局和页面可由入口直接组合。

示例中的 `routes.ts` 维护多条路由配置，`layout.tsx` 提供一个跨页外壳。路由表含 JSX 时可用 `routes.tsx`。只有需要单独创建路由器实例时才考虑提取 `router.ts`。文件路由框架的特殊入口遵循框架约定。

小项目使用 React Router 时，可在 `App.tsx` 装配路由和已有的全局提示宿主。只有登录页与一组受保护页面时，登录页单独匹配，业务页共用一个守卫和 `layout.tsx`。授权流程或浮层增多后再按下面的职责拆分。

## 大型应用：多套外壳和跨页业务复用

增加项目详情页、活动记录和独立设置区。任务页与项目详情页复用任务列表，项目详情页还显示活动记录。导航角标和列表依赖同一批任务数据。下例还展示了可选的登录、授权与账户通知模块，具体挂载关系见[路由与浮层案例](routing-and-overlays.md)。

```text
src/
├── main.tsx                    # 挂载根组件
├── app/
│   ├── App.tsx                 # 组合应用级依赖和路由
│   ├── AppProviders.tsx        # 装配多个应用级 Provider
│   └── overlays/
│       ├── ToastRoot.tsx       # 跨页面的短时提示
│       └── NotificationRoot.tsx # 账户通知宿主，由业务区共享
├── routes/
│   ├── paths.ts                # 路径与参数编码
│   ├── RequireSession.tsx      # 等待会话就绪，处理未登录访问
│   └── tree.tsx                # 组合页面、会话守卫、布局与浮层路由
├── layouts/
│   ├── AuthLayout.tsx          # 登录与授权流程的简洁外壳
│   ├── SignedInLayout.tsx      # 已登录业务区共用的通知宿主
│   ├── WorkspaceLayout.tsx     # 工作区导航、任务角标与内容插槽
│   └── SettingsLayout.tsx      # 设置区导航和内容插槽
├── pages/
│   ├── HelpPage.tsx            # 公开帮助
│   ├── LoginPage.tsx           # 登录入口
│   ├── AuthCallbackPage.tsx    # 外部授权返回入口
│   ├── ConnectPage.tsx         # 同一地址内登录并确认授权
│   ├── ConsentPage.tsx         # 需要当前身份的授权确认
│   ├── NotFoundPage.tsx        # 未匹配的路径
│   ├── TasksPage.tsx           # 组合个人任务视图
│   ├── TaskDetailPage.tsx      # 直接访问任务详情的整页入口
│   ├── ProjectPage.tsx         # 组合项目任务和活动两个区块
│   └── SettingsPage.tsx
├── containers/
│   ├── LoginForm.tsx           # 提交登录、呈现局部反馈
│   ├── TaskDetail.tsx          # 整页和浮层共用的详情业务
│   ├── TaskDetailDialog.tsx    # 从列表打开时的对话框与关闭行为
│   ├── TaskList/
│   │   ├── index.tsx           # TaskList 组合列表与批量操作区
│   │   ├── useTaskList.ts      # 通过 Store 订阅数据和提交操作
│   │   ├── TaskBulkActions.tsx # 批量操作区的独立业务流程
│   │   ├── buildRowMenu.ts     # 根据输入计算菜单项的纯函数
│   │   └── TaskRow.tsx         # 仅任务列表使用的行视图
│   └── ActivityFeed.tsx        # 独立的活动记录容器
├── components/
│   ├── EmptyState.tsx
│   └── Pagination.tsx
├── store/
│   ├── index.ts                # 组装全局状态并提供公共入口
│   └── features/
│       └── tasks/
│           ├── queries.ts      # 任务读取、缓存与刷新
│           ├── commands.ts     # 写入、反馈和恢复
│           └── selectors.ts    # 按范围派生列表与角标
├── services/
│   ├── auth.ts                 # 对接已有认证接口
│   ├── tasks.ts                # 任务接口
│   └── activity.ts             # 活动记录接口
└── domain/
    └── tasks.ts                # 多处复用的任务状态转换规则
```

这里的 `store/` 表示一套状态管理系统，`features/` 容纳多个业务域。个人任务页、项目页和导航角标都读取 `store/features/tasks/`。容器按列表、详情和批量操作等功能组织，共用任务域的公开入口。查询和命令通过 `services/tasks.ts` 访问后端。参阅[任务列表的数据流与拆分案例](module-boundaries.md)。

## 从单文件到目录的判断

| 变化 | 最小调整 |
| --- | --- |
| 任务页增加一种筛选方式 | 在现有页面或容器处理。可分享的筛选参数沿用 URL 约定 |
| 第二个页面需要同一列表和操作 | 给原容器增加明确的范围参数，页面分别传入。容器本身可以继续用单文件 |
| 设置区仅多一个标题 | 复用 `layout.tsx` 的标题插槽即可。出现独立外壳时再提取 `layouts/SettingsLayout.tsx` 等具名布局 |
| 路由开始同时维护嵌套、深链解析和多种进入策略 | 可将 `routes.ts` 拆为 `routes/paths.ts` 和 `routes/tree.tsx`，保持原有 URL 和导航语义 |
| 列表的订阅、行视图和操作开始独立变化 | 将该容器扩为目录，保留稳定的对外入口。简单的活动容器继续使用单文件 |
| 多个消费者需要同一份数据 | 先复用已有查询或状态模块。共享读写逻辑增长后，再按数据归属细分文件 |

这些变化可以独立发生。例如一个应用可以同时使用 `routes.ts`、`layout.tsx` 和模块化的 `containers/TaskList/`。本例从单文件迁入 `containers/TaskList/index.tsx`，函数名保持 `TaskList`，文件末尾仍写 `export default memo(TaskList)`。独立的 `TaskRow.tsx` 同理导出 `memo(TaskRow)`。

迁移时用原调用方验证大小写、类型导入与懒加载。若解析规则要求显式文件路径，保留原文件组合或转发到具体实现。已有具名导出、聚合入口或包子路径时优先保留，避免为统一示例改动消费者。
