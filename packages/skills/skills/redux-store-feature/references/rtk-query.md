# RTK Query 实现参考

## 读取与派生

先确定项目由谁保存实体结果。RTK Query 已承担实体缓存时，复用对应的查询、selector 和更新策略。若它只负责发起请求、订阅与刷新，由其他 slice 或实体 store 保存权威数据，则继续使用该数据源的公开 selector 和写入流程。新增 endpoint 沿用已有 API slice、baseQuery、认证和错误形状。

RTK Query 缓存是实体数据源且组件需要直接消费查询结果时，使用项目的查询 hook。需要在 selector 组合多域数据时，固定参数的 `endpoints.getItem.select(arg)` 在模块级创建一次。动态参数使用稳定的 selector 实例或项目已有的选择方式，避免在每次 selector 计算中重新创建实例。

```ts
const selectItemsResult = itemsApi.endpoints.getItems.select(undefined)

export const selectItemsSummary = createSelector(selectItemsResult, (query) => ({
  status: query.status,
  items: query.data ?? [],
}))
```

调用方使用查询 hook 或应用已存在的订阅启动请求。端点 selector 只读取 RTK Query 缓存，业务 selector 按项目约定读取相应的数据源。按项目的完整就绪条件处理认证、配置和参数，再使用 `skip` 或 `skipToken`。展示时保留状态和数据的区别，按是否已有上次结果决定刷新期间的界面。

## 写入后的缓存

- 服务端返回完整权威快照、受影响的缓存键可精确定位时，可在成功后用缓存更新工具回填。
- 写入影响多条筛选结果、排序、列表总量或难以确定的派生字段时，按项目约定做定向失效，让相关视图重取。按实际参数更新 list 和 detail，避免只更新一个入口。
- 低风险、可撤销的即时操作适合乐观更新。保存、删除等操作按交互风险选择。处理 `queryFulfilled` 的拒绝并验证失败回退。连续 mutation 修改同一份缓存时，评估补丁回滚是否会覆盖后一次结果，必要时改为成功后更新或失败后重新取数。

## 从请求适配到 React 消费

以下以 RTK Query 缓存为实体数据源，示范用户会话内的列表 feature。复用目标仓库的 `api`、请求适配器、认证机制、类型化 hooks 和视图组件。已有实体由其他 store 管理时，沿用它的 selector 和更新路径。示例中的 `itemRequests` 返回现有 baseQuery 支持的请求描述，由适配器决定实际地址、参数和凭证。会话标识用于隔离缓存和写入，使用非敏感值。

### 注册端点与缓存

```ts
type Item = { id: string; label: string }
type SessionQuery = { sessionScope: string }
type RenameItem = SessionQuery & { id: string; label: string }

const itemsApi = api.enhanceEndpoints({ addTagTypes: ['SessionItems'] }).injectEndpoints({
  endpoints: (build) => ({
    getItems: build.query<Item[], SessionQuery>({
      query: ({ sessionScope }) => itemRequests.list(sessionScope),
      providesTags: (_result, _error, { sessionScope }) => [
        { type: 'SessionItems', id: sessionScope },
      ],
    }),
    renameItem: build.mutation<Item, RenameItem>({
      query: ({ sessionScope, id, label }) => itemRequests.rename(sessionScope, id, { label }),
      invalidatesTags: (_result, error, { sessionScope }) =>
        error ? [] : [{ type: 'SessionItems', id: sessionScope }],
    }),
  }),
})

export const { useGetItemsQuery, useRenameItemMutation } = itemsApi
```

新增端点沿用共享 API 的 reducer 和 middleware。项目初始化共享 API 时，在 store 挂载一次 `[api.reducerPath]: api.reducer`，并按已有顺序追加 `api.middleware`。有客户端 slice 的 feature 再注册自己的 reducer。已有相同标签和 store 注册时直接复用。

### 启动查询与处理交互

下例用当前会话标识作为子视图的 key，让查询和写入反馈在切换会话时有清晰的生命周期。实际组件可沿用项目已存在的认证边界和订阅方式。

```tsx
function ItemsPage() {
  const sessionScope = useAppSelector(selectActiveSessionScope)
  if (sessionScope == null) return <QueryUnavailable />

  return <SessionItems key={sessionScope} sessionScope={sessionScope} />
}

function SessionItems({ sessionScope }: SessionQuery) {
  const query = useGetItemsQuery({ sessionScope })
  const [renameItem, mutation] = useRenameItemMutation()

  return (
    <ItemsView
      items={query.currentData}
      loading={query.isFetching}
      error={query.error}
      saving={mutation.isLoading}
      saveError={mutation.error}
      onRename={(id, label) => {
        void renameItem({ sessionScope, id, label })
      }}
    />
  )
}
```

`ItemsView` 根据当前数据与加载状态区分首次取数、刷新、失败及确认后的空列表。需要派生其他状态时，在已建立订阅的前提下，用相同参数选择缓存。

### 验证会话隔离

切换或退出会话时，沿用项目的退出流程停用旧订阅和写入，清理或隔离用户缓存和持久化状态。请求适配器在发出请求时核对绑定的会话，避免把旧任务交给新会话的凭据。已发出的响应按会话或请求标识限制回写。项目采用集中清理时，可用共享 API 的 `resetApiState()` 清空缓存，并单独处理已发出的请求和其他状态来源。

做一条可控顺序的回归用例：会话 A 的请求保持挂起，切换到会话 B，再让 A 的结果返回。断言 B 的列表和反馈来自 B，旧结果无法进入当前视图或持久化层。另覆盖写入失败和相关视图刷新。

## 回归验证

覆盖 endpoint 的参数与返回形状、跳过条件、请求完成和失败、受影响视图更新、重叠写入、会话切换和缓存清理。测试读写同一缓存键，避免用错误参数给命中了不同键的 selector 制造假数据。
