# Redux feature 参考

## 先确定所有权

| 数据或动作 | 常见位置 |
| --- | --- |
| 单次会话的编辑草稿、弹窗和 hover | 局部状态或领域 hook |
| 跨组件、跨路由共享的客户端状态 | feature slice |
| HTTP 等服务端数据 | 仓库指定的请求缓存、实体 slice 或其他权威来源 |
| 独立的外部请求、平台桥接和错误归一化 | service 或现有适配器 |
| 命令编排、请求去重、全局事件接线 | thunk、listener middleware 或既有副作用层 |
| 对输入做纯计算或校验 | 域内纯函数 |
| 展示时需要拼接缓存与客户端状态 | selector |

重新挂载后状态是否应该保留、其他地方是否需要读取、数据能否从源推导，三者共同决定新增状态的所有者。已有实体继续使用当前数据源，派生值优先用 selector 计算。

### 沿用既有数据源

从当前消费者的 hook、selector 和公开 action 追踪到实际写入位置，确认读、写、派生和清理各由谁负责。查询请求的触发和缓存生命周期可能属于 RTK Query，实体的权威快照仍由 slice 或规范化 store 持有。此时继续通过已有订阅驱动取数，通过该数据源的 selector 读取。项目直接使用 RTK Query 缓存保存实体时，沿用现有 query key、缓存更新和失效策略。

新增消费者沿用同一权威数据源的读写边界和查询就绪条件。任务明确涵盖数据源迁移时，先列出读写入口和迁移步骤，再切换消费者和写入路径。

### 分层依赖

项目采用 service、store 和 UI 分层时，明确区分数据流和代码调用。UI 通过公开的 hooks、selector 和 action 消费 store，store 通过 service 或请求适配器访问外部系统，service 保持独立于 store 和 React。评审时从页面入口追到真实请求和回写路径，确认调用方沿用了项目规定的边界。

目标仓库无既定结构时，可考虑下面的组织。从真实的责任出发添加文件。

```text
<feature>/
  index.ts       # 对外接口
  slice.ts       # 共享客户端状态与同步动作
  actions.ts     # thunk、跨域动作或事件契约
  selectors.ts   # 复用的读取和派生
  api.ts         # 共享 API slice 注入的端点
  types.ts       # 跨文件共用且值得独立维护的类型
```

采用显式导出时，在 `index.ts` 列出消费者实际使用的项。若有跨 feature 依赖，把共享动作或类型放到两边都能安全依赖的模块，避免 root reducer 引进反向依赖。RootState 类型引用使用类型导入。团队如果采用查询缓存 → 组合 → slice 的 selector 分区，沿用完整排序；其他仓库按相邻 feature 的结构写。

## 异步、监听和清理

- 对重复触发使用现有请求去重机制或 thunk 的 `condition`。若配置会分发 condition rejection，在 reducer 区分 `action.meta.condition` 与真实错误。按任务需求处理 `meta.aborted` 和 requestId，避免迟到动作覆盖新状态。
- 全应用事件流由应用范围的 middleware 或启动层维护，组件专属订阅随组件生命周期管理。重新连接或取消时释放旧订阅，异步 listener 用 `try/finally` 清理。
- 根据项目会话边界处理登出、换账号和持久化恢复。用户态数据、查询缓存和挂起任务应随会话失效，设备级偏好的保留应有明确理由。测试迟到响应是否会把上一会话的数据带回来。
- 凭据仅交给用户已授权的服务。用普通 thunk 闭包传递敏感输入时，只分发脱敏后的开始、成功或失败 action。`createAsyncThunk` 会将入参写入生命周期 action 的 `meta.arg`，过滤错误对象无法处理此字段。检查中间件、缓存、持久化及错误上报路径。

## 评审和测试

从调用方到真实入口追一次 action 和订阅路径。验证 feature 注册、状态清空或保留、错误语义和 selector 稳定性。复用项目现有测试 store、transport mock 和 Provider。先配置 mock 再初始化引用该服务的 store。用测试区分正常失败、取消、重复提交和上一会话的迟到响应。
