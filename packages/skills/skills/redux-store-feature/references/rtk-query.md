# RTK Query 读写、缓存和同步参考

设计查询时，先确定用户切回页面能否复用当前键的快照。设计相关写入时，同时确定哪些交互能在响应前乐观更新，以及失败时如何恢复。参考[订阅、缓存与显示](#reads)、[写入与同步](#writes)和[缓存验收矩阵](#verification)。按需查阅[事件与访问边界](#access)和[接入示例](#example)。

<a id="reads"></a>

## 订阅、缓存与显示

先确认谁保存实体结果。查询缓存为权威数据源时，复用其 endpoint、selector 和写入策略。若 RTK Query 负责请求和刷新，实体由 slice 或其他 store 管理，则通过该数据源的 selector 读取并回写。两种架构都应复用目标应用的 API 实例、服务适配器、错误形状和注册入口，受保护的接口沿用已有认证。

| 决策 | 判断和落点 |
| --- | --- |
| 查询键 | 同一 API 实例中，语义等价的请求复用 endpoint 和规范化参数。按服务端实际使用的身份、授权范围、资源、过滤、排序和分页隔离结果。仅当服务端认为空值、顺序或空格等价时才合并。自定义序列化时，读、写和事件定位统一使用该规则。 |
| 局部筛选与远端搜索 | 接口返回完整清单时，本地筛选由 selector 派生。服务端按条件裁剪或授权时，使用独立查询键。远端搜索保留原始输入，防抖后启动稳定参数的查询，清空时回默认键。搜索按 ID 返回时，按顺序关联实体，并用接口支持的方式获取缺失实体。 |
| 就绪与订阅 | 按该查询实际依赖的参数、运行时配置与授权条件使用 `skip` 或 `skipToken`。公开且没有前置条件的查询可在对应消费者挂载时订阅。公共数据可由应用壳订阅，路由和弹窗按所需生命周期订阅。同键消费者可共用在途请求。端点 selector 只读取缓存，由 hook 或显式订阅触发请求。 |
| 新鲜度 | 根据业务可接受的陈旧时间、断线恢复和事件契约定校验策略。数值型 `refetchOnMountOrArgChange` 以秒为单位，订阅时比较上次成功读取的时间。持续挂载期间的轮询、重连与恢复可见按需配置。 |
| 保留时间 | `keepUnusedDataFor` 按秒设置，从最后一次退订后计时。常用且有界的快照可随会话保留，详情和高基数搜索通常需要回收。配合会话级保留时，退出或失权要主动清理。 |
| 容量 | 按真实键基数评估内存。RTK Query 的回收时间不限制条目数量。若需限制离屏键，优先用仓库已有的容量机制，保护活跃和在途条目。 |

显式分开**是否允许展示、何时校验、何时回收**。按真实路由和订阅生命周期走查首次进入、离开和切回，验证第一帧及其后的请求次数。有效快照可在校验时继续呈现，离屏回收仍沿用原定策略。搜索防抖定时器随输入、卸载或适用的身份变化取消。

应用确有容量限制时，只维护离屏键及最近使用索引。重新订阅时移出索引，最后一个订阅退出且请求结束时才计入，驱逐前再次核对订阅和请求状态。自然回收和会话结束同步清理索引。单键驱逐所依赖的内部接口如已由项目封装，应集中复用并在依赖升级时验证。

### 按当前键渲染

| 优先判断 | 界面行为 |
| --- | --- |
| 查询的实际前置条件未就绪 | 跳过请求，隐藏不属于当前键或范围的数据。 |
| 接口明确表明资源已不可访问 | 立即撤下快照及派生视图，按服务契约显示相应状态。 |
| 当前键有有效快照 | 展示内容或成功空态，包括业务允许的空数组、零与 `null`。保留滚动、选中和输入。后台校验与临时失败用局部反馈。 |
| 当前键无快照且正在请求 | 显示局部首次加载态。 |
| 当前键无快照且请求失败 | 显示可恢复错误和可用的重试入口。 |

直接使用 React 查询 hook 时用 `currentData` 读取当前参数的结果，`data` 可能保留上一参数的结果。示例和表格将 `undefined` 留给尚未取得数据的状态。选择器直接读取当前键；在可复用派生中优先依赖结果的稳定 `data` 引用。已有父级维护订阅的子组件可只消费 selector，独立挂载的消费者要确认供给路径。列表、弹窗和角标复用同一派生逻辑。

<a id="writes"></a>

## 写入与同步

设计 mutation 时优先评估前端乐观更新。先列出每个写入口的确认值、待确认意图、即时反馈、失败处理和受影响视图，核对接口回执能否结算该操作。有同一资源重叠写入的路径时，按契约选择去重、串行或可按操作 ID 对账的意图队列。不同资源独立结算。

| 情况 | 处理 |
| --- | --- |
| 可逆且结果可预测 | 在确认值上叠加目标操作的意图，成功按权威回执结算，失败撤掉本次意图。按操作 ID 校验结算对象。补丁的 `undo()` 适用于不会覆盖后续更新的情况。 |
| 需确认、难撤销或服务端决定关键结果 | 先显示局部进行中，确认后再回填。批量写入逐项结算。回执超时而提交结果未知时，按项目幂等或版本协议校验后再决定是否重试。 |
| 回执足以定位并更新全部受影响数据 | 更新权威数据源。查询缓存持有实体时，`updateQueryData` 用于已存在的键。列表、详情或搜索位于不同键时，按相关范围枚举已加载参数，例如 `selectCachedArgsForQuery`。 |
| 回执无法推导成员关系、排序或总量 | 定向失效或校验受影响查询。标签失效可能引发活跃查询重读或移除未订阅项。业务需要保留离屏快照时，使用现有的待校验机制，在恢复订阅时校验，保留原定回收期限。 |
| 写入已确认，但后续校验暂时失败 | 保留已确认结果和可恢复的状态。发生访问撤销时按访问契约清理。 |

使用 `queryFulfilled` 或 `.unwrap()` 时处理拒绝。结算前核对缓存键、实体和操作标识。数据带有会话或权限边界时一并核对该边界。键已回收或实体已撤下时，旧回执不能重新创建数据。只移除分组成员关系的操作仅更新对应关系。查询缓存按键存储结果，列表、详情、分页和搜索之间需要显式同步。

### 防止旧读取覆盖新回执

- 只有在服务端版本能比较且涵盖相关字段时，才按实体版本保留较新的确认字段，并叠加尚未结束的意图。单行版本无法判定列表中缺失的项是新建、删除还是查询范围变化。自定义 `merge` 时验证引用复用和成员语义。
- 没有可比版本时，记录读键、请求 ID 和读取开始时的变更序号，受会话约束的读取同时记录会话代次。读结果晚于写入确认回到客户端时，在结果可见前合并读取开始后确认的回执。无法安全合并时丢弃过期结果并安排校验。每个回执只在需要它的在途读取期间保留，结算应幂等。
- 只合并同键的网络校验。保留单笔写入回执。在途请求结束后如仍有更新待校验，再进行一次必要读取。新事件在校验期间到达时更新待校验版本。键退出授权范围或被回收后停止相关工作。

<a id="access"></a>

## 事件与访问边界

按现有接口契约应用本节。只有 feature 消费外部事件，或任务影响受保护的数据、订阅、写入和清理时，才需要相应设计及验收。公开数据沿用实际查询就绪条件，纯本地状态走组件或 store 的常规生命周期。

Service 封装 SSE、WebSocket、宿主或跨标签页消息，store 按实际生命周期建立和释放连接。使用协议支持的序号或事件 ID 去重，断线缺失事件时按契约补齐或校验。确定事件影响的键和视图，已加载范围按需同步。避免为从未访问的范围发请求，除非产品有预取需求。用 `onCacheEntryAdded` 时，缓存条目移除与最后一位消费者离开可能相隔一段时间。连接释放边界要和业务寿命匹配。

| 结果 | 处理及恢复 |
| --- | --- |
| 断网、超时或临时服务错误 | 保留仍有效的快照。有适当的重试入口，自动重试按应用策略限次、退避并随范围失效停止。 |
| 认证失效 | 按应用的认证恢复流程处理。确认会话无效时关闭访问、清理会话数据，待新身份就绪再订阅。 |
| 读取被拒绝，或明确表示不可读、资源消失的响应 | 依据服务契约和仍有效的请求范围，立即清除对应快照、派生引用和待处理工作。重新获准并成功读取后才恢复。后续临时失败不得恢复被撤下的数据。 |
| 只有写入被拒绝 | 终止该操作，撤销对应意图，刷新写权限。仍被授权读取的数据继续有效。 |
| 版本冲突或写入结果未知 | 查验权威版本并保留可恢复的意图，确认可安全重放时再重试。 |

退出或撤权时，先令 UI 和 selector 的旧范围不可用，停止旧订阅、延迟校验、重试和事件处理，再按仓库机制取消请求、清除受影响的结果和派生状态。只在整个 API 缓存都属于退出范围时使用 `resetApiState()`。单一资源撤权应清受影响的数据和引用。共享 store 中，每次回填或继续异步工作前检查捕获的会话代次与权限范围。客户端取消无法撤销已到达服务端的写入。

<a id="example"></a>

## 接入示例：会话内的列表和改名

示例以 RTK Query 缓存作为实体数据源。使用目标仓库已有的 `api`、请求适配器、认证、类型化 hook 与组件。这里的 `itemRequests` 生成现有 baseQuery 支持的请求描述，实际认证和会话检查由适配器完成。示例会话标识是可用于查询键的非敏感代次。生命周期数值来自应用已有的 `itemQueryPolicy`。若权威快照由其他 store 保存，用已有的实体 selector 和回写流程，查询订阅继续负责取数。

示例的会话键与清理适用于结果随会话变化的接口。公开列表使用实际查询参数，公开且无参数的列表可使用 `void` 作为查询参数类型。切页缓存、请求就绪和写入反馈规则同样适用。

```ts
type Item = { id: string; label: string }
type SessionQuery = { sessionScope: string }
type RenameItem = SessionQuery & { id: string; label: string }

const itemsApi = api.enhanceEndpoints({ addTagTypes: ['SessionItems'] }).injectEndpoints({
  endpoints: (build) => ({
    getItems: build.query<Item[], SessionQuery>({
      query: ({ sessionScope }) => itemRequests.list(sessionScope),
      keepUnusedDataFor: itemQueryPolicy.retainAfterUnsubscribeSeconds,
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

示例假设改名可能改变列表排序，使用会话范围的标签校验。如果服务返回足够的字段且顺序可确定，可按同一个查询键回填。共享 API 的 reducer 和 middleware 各注册一次，业务 slice 只在确有客户端业务状态时注册。

```tsx
function ItemsPage() {
  const sessionScope = useAppSelector(selectReadySessionScope)
  if (sessionScope == null) return <QueryUnavailable />

  return <SessionItems key={sessionScope} sessionScope={sessionScope} />
}

function SessionItems({ sessionScope }: SessionQuery) {
  const query = useGetItemsQuery(
    { sessionScope },
    { refetchOnMountOrArgChange: itemQueryPolicy.revalidateAfterSeconds },
  )
  const [renameItem, mutation] = useRenameItemMutation()
  const hasData = query.currentData !== undefined

  return (
    <ItemsView
      items={query.currentData}
      loading={!hasData && query.isFetching}
      refreshing={hasData && query.isFetching}
      error={query.error}
      onRetry={() => {
        if (!query.isUninitialized) void query.refetch()
      }}
      saving={mutation.isLoading}
      saveError={mutation.error}
      onRename={(id, label) => {
        void renameItem({ sessionScope, id, label })
      }}
    />
  )
}
```

`selectReadySessionScope` 体现应用的完整就绪与权限判断。退出或撤权时使用项目的清理流程。视图保持已取得的快照，包括确认的空列表，并把刷新、首次失败和保存失败分别呈现。改名按示例定义单次保存交互，完成前禁用该操作；多个入口或需要重叠写入时，在写入层按实际资源建立并发约束。查询 selector 使用与订阅完全相同的参数。

<a id="verification"></a>

## 缓存验收矩阵

先跑切页缓存和适用的乐观更新，再按真实的并发或业务边界选用例。给 service 注入可控制完成顺序的测试桩，使用实际 reducer 和 middleware。在响应放行前后断言视图或 selector、请求次数和最终结果。测试缓存时用虚拟时钟推进配置的窗口，确认退订时没有其他消费者。

| 适用范围 | 测试动作 | 响应前和最终断言 |
| --- | --- | --- |
| 切页缓存优先 | 首次进入，再挂载同键消费者 | 有就绪门槛时，门槛满足前零请求。首次加载时同键只有一个在途请求。 |
| 切页缓存优先 | 离开后在新鲜度边界前后分别重新订阅 | 两次都即时展示当前有效快照。达到校验阈值时后台重读。 |
| 切页缓存优先 | 最后一位消费者退出后超过保留时间 | 到期的键回收，重新进入按首次访问处理。按需保留的键沿用约定的清理边界。 |
| 切页缓存优先 | 首次成功为空，刷新暂时失败 | 保留成功空态和可恢复反馈。重试成功后用新结果替换。 |
| 适合乐观更新的写入优先 | 延迟成功或失败回执 | 回执前用户即可看到预期值。成功时合并回执，失败时撤销对应意图。相关视图保持一致。 |
| 有重叠写入 | A、B 并发写，B 成功后 A 失败 | 两项有及时反馈，失败只撤销 A，B 的新值保留。 |
| 有读写交错 | 旧 GET 晚于写入回执 | 已确认的新值持续可见，需要的后续校验按键合并。 |
| 有远端搜索 | 搜索快速输入、A → B、清空 | 仅稳定参数发请求，A 晚到时 B 不串数据，清空使用默认键。 |
| 有缓存容量限制 | 离屏键超过已配置的容量 | 仅驱逐符合条件的最早键，活跃和在途条目仍在。 |
| 有外部事件 | 同键读取期间收到重复事件 | 校验请求按约定合并，事件连接在生命周期结束时释放。 |
| 有撤权路径 | 已成功读取后收到读拒绝，再遇到临时错误 | 快照和派生视图立即撤下，成功授权读取后恢复。单独写拒绝保留合法的读取快照。 |
| 有身份切换 | 登出或切换账号后放行旧回执 | 旧请求、事件、定时器及待确认操作不能污染新会话或持久化状态。 |

API 行为可按目标仓库的版本查阅 [Redux 缓存行为](https://redux.js.org/toolkit/rtk-query/usage/cache-behavior)、[查询状态](https://redux.js.org/toolkit/rtk-query/usage/queries)、[手动缓存更新](https://redux.js.org/toolkit/rtk-query/usage/manual-cache-updates)和[缓存工具](https://redux.js.org/toolkit/rtk-query/api/created-api/api-slice-utils)。
