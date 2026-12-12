# React Router 路由、布局与浮层案例

沿用[任务管理应用](directory-patterns.md)的目录。以下示例使用 React Router 7 声明式路由，按需选取登录、外部授权和通知分支。已有 Router 的项目在现有路由树中组合这些入口。

## 先划分访问范围

| 页面 | 路径 | 访问条件与布局 |
| --- | --- | --- |
| 帮助 | `/help` | 公开访问，独立展示 |
| 登录 | `/login` | 使用 `AuthLayout`。进入前已有会话与本页登录成功分别沿用原回跳流程 |
| 第三方授权回调 | `/auth/callback` | 使用 `AuthLayout`。允许尚未建立会话的用户完成回调，也允许已有会话的用户完成绑定 |
| 混合认证入口 | `/connect` | 访客就地登录，已登录用户在同一地址确认当前账号与授权请求 |
| 授权确认 | `/authorize` | 需要有效会话和待确认的授权请求。保留简洁的 `AuthLayout` |
| 个人任务、项目详情 | `/tasks`、`/projects/:projectId` | 登录后进入 `WorkspaceLayout`，项目访问还需核对资源权限 |
| 任务详情 | `/tasks/:taskId` | 从列表进入时可叠加浮层，直接访问时展示整页。两种展示共用访问规则 |
| 设置 | `/settings` | 登录后进入 `SettingsLayout`，与工作区共用账户通知 |

## 应用与路由树

下面的 TSX 片段按注释标明归属文件，省略项目内部导入和各文件末尾的导出。沿用仓库和路由框架约定。缺少约定时，各文件主组件分别从 React 引入 `memo` 并在末尾默认导出，例如 `routes/tree.tsx` 写 `export default memo(AppRoutes)`。同文件的 `LoginEntry`、`LoginVisit` 和 `TaskOverlay` 是私有组件，无需导出或额外包裹。

`useSession()` 代表仓库已有会话入口，返回恢复中、恢复失败、访客或已登录状态。示例用已有的非敏感会话标识 `session.scope` 判断浮层来源是否仍有效。项目已有路由状态管理时沿用其判定方式。

```tsx
import { useState } from 'react'
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, matchPath, useLocation, useNavigate } from 'react-router'

// app/App.tsx
function App() {
  return (
    <BrowserRouter>
      <AppProviders>
        <AppRoutes />
        <ToastRoot />
      </AppProviders>
    </BrowserRouter>
  )
}

// routes/tree.tsx
function AppRoutes() {
  const location = useLocation()
  const session = useSession()
  const background = taskBackground(location, session)
  const pages = (
    <Routes location={background ?? location}>
      <Route path="/help" element={<HelpPage />} />
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginEntry />} />
        <Route path="/auth/callback" element={<AuthCallbackPage />} />
        <Route path="/connect" element={<ConnectPage />} />
      </Route>
      <Route element={<RequireSession />}>
        <Route element={<AuthLayout />}>
          <Route path="/authorize" element={<ConsentPage />} />
        </Route>
        <Route element={<SignedInLayout />}>
          <Route element={<WorkspaceLayout />}>
            <Route path="/tasks" element={<TasksPage />} />
            <Route path="/tasks/:taskId" element={<TaskDetailPage />} />
            <Route path="/projects/:projectId" element={<ProjectPage />} />
          </Route>
          <Route element={<SettingsLayout />}>
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
        </Route>
      </Route>
      <Route path="/" element={<Navigate to="/tasks" replace />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
  return (
    <>
      {pages}
      {background && (
        <Routes>
          <Route path="/tasks/:taskId" element={<TaskOverlay />} />
        </Routes>
      )}
    </>
  )
}

// layouts/SignedInLayout.tsx
function SignedInLayout() {
  return (
    <>
      <Outlet />
      <NotificationRoot />
    </>
  )
}
```

无路径的父路由只组织共享行为和外壳。各布局通过 `<Outlet />` 渲染子页。`AuthLayout` 只负责视觉布局，同一个外壳可以分别用于公开登录页和受保护的授权确认页。工作区与设置区切换时，外层 `SignedInLayout` 持续挂载。已有单一业务布局时可将通知宿主直接放在其中。

## 会话守卫和登录后回跳

先查清谁在登录完成后导航，以及如何保存和校验目标。每次成功只由一个入口导航。若现有路由、表单或授权回调已负责收尾，复用该流程。下例假设首次会话恢复完成后进入登录页，由表单流程处理本页登录成功的回跳。

```tsx
// routes/RequireSession.tsx
function RequireSession() {
  const session = useSession()
  const location = useLocation()
  if (session.status === 'loading') return <SessionPending />
  if (session.status === 'error') return <SessionRetry />
  if (session.status === 'guest') {
    const target = resolveReturnTo(location.pathname + location.search + location.hash)
    return <Navigate to="/login" state={{ returnTo: target }} replace />
  }
  return <Outlet />
}

// routes/tree.tsx
function LoginEntry() {
  const session = useSession()
  if (session.status === 'loading') return <SessionPending />
  if (session.status === 'error') return <SessionRetry />
  return <LoginVisit signedIn={session.status === 'ready'} />
}

type LoginVisitProps = { signedIn: boolean }

function LoginVisit(props: LoginVisitProps) {
  const { signedIn } = props
  const location = useLocation()
  const [arrivedSignedIn] = useState(signedIn)
  const returnTo = resolveReturnTo(location.state?.returnTo)
  if (arrivedSignedIn) return <Navigate to={returnTo} replace />
  return <LoginPage returnTo={returnTo} />
}
```

- `LoginVisit` 只记录本次进入时的身份。访客进入后，由 `pages/LoginPage.tsx` 组合 `containers/LoginForm.tsx`，等提交和必要的后续步骤完成再回跳。会话提前更新时仍保留表单，失败留在原页。这里的 `loading` 专指首次恢复，提交进度和后台续期沿用各自的状态。若会话可在其他窗口完成登录，沿用项目对此类事件的处理。
- `resolveReturnTo` 是项目提供的目标校验函数。只放行已知、可返回的站内路径和允许保留的参数，排除外部地址、登录页和回调页。缺失或无效时回到 `/tasks`。例如访客直达 `/projects/42?tab=activity#latest`，登录后回到相应项目、页签和锚点。回跳目标只携带可公开的导航信息。
- 外部授权会离开应用时，使用现有认证流程保存和恢复目标。`AuthCallbackPage` 先交给认证层校验并完成回调，再按已验证的目标跳转。取消或失败时提供重试或返回入口。授权确认页从认证层读取待确认请求，缺失或过期时提示重新发起。
- 已登录但访问被拒绝时，展示无权限状态或返回可访问页面。使用 loader、action 或服务端渲染时，在对应数据入口检查访问条件。后端独立校验每次受保护的读写。

## 混合认证入口

例如用户从另一客户端打开 `/connect`。该页复用 `AuthLayout`，直接匹配两种身份。仅访客可进入的守卫会把已登录用户送走，强制登录的守卫会中断原地登录。页面通过现有授权流程保留请求上下文，按以下阶段展示。

| 阶段 | `pages/ConnectPage.tsx` 的行为 |
| --- | --- |
| 恢复会话或校验授权请求 | 展示等待状态，待身份和请求就绪后再显示对应操作 |
| 访客 | 在当前页复用登录表单，成功后继续本次授权，跳过普通登录页的默认回跳 |
| 已登录且请求有效 | 核对当前账号和授权范围，等待明确确认或取消。换账号后重新校验请求和身份 |
| 完成、取消或请求过期 | 按已有协议返回调用方、展示完成页或提示重新发起。避免重复提交 |

例如已有授权流程通过 `useConnectionRequest()` 提供请求状态和原地登录的后续动作时，可由页面组合视图。具体的请求校验、取消和完成处理由现有授权流程负责。

```tsx
// pages/ConnectPage.tsx
function ConnectPage() {
  const session = useSession()
  const request = useConnectionRequest()
  if (session.status === 'error') return <SessionRetry />
  if (session.status === 'loading' || request.pending) return <SessionPending />
  if (!request.valid) return <RequestUnavailable />
  if (session.status === 'guest') {
    return <LoginForm onSuccess={request.resume} />
  }
  return <AccountConfirmation request={request} />
}
```

本例中 `request.pending` 涵盖登录提交和重新校验阶段。若表单持有提交中的状态，保留表单挂载至完成，再进入确认步骤。当产品只允许已登录用户访问确认页时，使用受保护的 `/authorize` 分支即可。只有实际支持两种入口时才同时注册。

## 会话切换与隔离

先确认现有 Store、Provider、请求层或宿主如何隔离身份。切换时让旧数据立即失去可见性，释放旧订阅，清理账户消息并拦截迟到回执。即使布局持续挂载，订阅也要随身份变化切换。已有机制覆盖这些行为时，守卫直接渲染 `<Outlet />`。

若局部草稿等状态无法通过原机制隔离，可在最小的相关子树使用稳定的会话标识作为 `key`。只有产品要求整个受保护区域重新初始化时，才重建整棵子树，并核对输入、焦点、订阅次数及缓存复用。常规续期和切页沿用原有挂载策略。

## Overlay 按生命周期挂载

| 范围 | 示例 | 挂载与清理 |
| --- | --- | --- |
| 整个应用 | `app/overlays/ToastRoot.tsx` | 在主题、语言和提示队列的 Provider 内挂载一次。登录、回调和业务页都可发出短时提示。切换身份时清理旧账户相关内容 |
| 已登录业务区 | `app/overlays/NotificationRoot.tsx` | 在 `SignedInLayout` 内接入当前账户的通知队列或订阅。退出业务区时释放本层订阅，退出登录或换账号时清理旧队列并隔离迟到事件 |
| 路由驱动 | 任务详情、可分享的设置页 | 由 URL 与进入来源共同决定整页或浮层展示，沿用原有历史和背景页策略 |
| 单个布局或功能 | 工作区命令面板、任务编辑弹窗 | 由所属布局或容器维护开合、输入和焦点恢复。离开时按产品约定清理或保留 |

以上划分取决于消息的可见范围。若通知也包含面向访客的系统公告，可将展示宿主提升到应用根部，账户消息订阅仍由登录后的模块管理。若路由切换需要保留消息，队列的生命周期也要覆盖这次切换。

根组件负责连接队列与展示层。纯提示卡片和对话框可放入 `components/`，业务容器通过公开的提示接口触发反馈。已有组件库提供宿主时直接复用。使用 Portal 时分别检查挂载目标、主题样式、层级和键盘焦点。仅需一个全局提示时，在 `App.tsx` 直接挂载即可。

## 路由驱动型 Overlay

当任务详情需要独立 URL、可分享链接或浏览器历史时，复用现有路由与弹窗机制。下例由列表链接新增一条历史记录，并保存背景位置。主路由继续匹配原列表，第二组路由按当前地址显示详情浮层。单纯的本地确认框可继续由容器控制。

```tsx
// pages/TasksPage.tsx 内的任务链接
type TaskLinkProps = { taskId: string }

function TaskLink(props: TaskLinkProps) {
  const { taskId } = props
  const { pathname, search, hash } = useLocation()
  const session = useSession()
  const to = '/tasks/' + encodeURIComponent(taskId)
  if (session.status !== 'ready') return null
  return (
    <Link to={to} state={{ background: { pathname, search, hash }, scope: session.scope }}>
      打开详情
    </Link>
  )
}

// routes/tree.tsx
function taskBackground(
  location: ReturnType<typeof useLocation>,
  session: ReturnType<typeof useSession>,
) {
  if (session.status !== 'ready' || !matchPath('/tasks/:taskId', location.pathname)) return
  const source = location.state
  if (source?.scope !== session.scope || source?.background?.pathname !== '/tasks') return
  const { pathname, search, hash } = source.background
  if (typeof search !== 'string' || typeof hash !== 'string') return
  return { pathname, search, hash }
}

function TaskOverlay() {
  const navigate = useNavigate()
  return <TaskDetailDialog onClose={() => navigate(-1)} />
}
```

- **列表进入。** 记录可恢复的列表地址与筛选条件。保持列表挂载和已有订阅，避免重复拉取。浮层与整页通过同一个任务容器读取详情，使用相同的权限判断。第二组路由位于业务布局之外，依赖的上下文应由共同祖先提供。
- **关闭与前进。** 本例仅在已知列表链接新增历史记录时后退一步。关闭按钮和 Esc 复用同一个关闭动作，浏览器后退由路由直接关闭，避免再次后退。恢复触发元素的焦点和原有滚动位置。前进时仍有有效背景即可重开。
- **直接访问。** 新标签页打开、缺少可靠来源或背景已失效时，按产品约定显示整页或构造默认背景。此时关闭使用明确的站内目标。刷新后若历史状态仍存在，按仓库的恢复策略判断背景是否有效。
- **会话变化。** 背景信息只决定展示方式。会话失效时停止渲染受保护的浮层和背景，由主路由对当前可见 URL 执行一次登录处理。换账号后丢弃旧背景并重新判断当前资源权限。已有宿主负责这些行为时复用其处理路径。

## 验收场景

按项目实际支持的入口选用。

- 已登录用户进入登录页时直接回跳。访客提交时模拟会话先更新、表单后完成，验证最终只导航一次。
- 分别以访客、已登录身份进入混合页，验证原地登录、确认、取消及过期路径。直接访问回调和受保护确认页时各自遵循入口约定。
- 从列表打开详情，检查 URL、背景挂载和请求次数，分别验证关闭、后退、前进和直接访问。浮层中失去会话时只有一个导航入口。
- 工作区切到设置区时账户通知保持单实例。换账号时旧数据、订阅和消息隔离，保留允许复用的布局。登出后释放账户订阅。

路由语义可查阅 [React Router 嵌套路由](https://reactrouter.com/start/declarative/routing)、[Navigate](https://reactrouter.com/api/components/Navigate) 和[重定向目标校验](https://reactrouter.com/api/utils/redirect)。
