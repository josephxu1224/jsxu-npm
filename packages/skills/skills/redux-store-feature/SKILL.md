---
name: redux-store-feature
description: 在已有 Redux Toolkit 项目中新增或改动状态 feature，选择 slice、thunk、selector、listener 和 RTK Query 的职责，并验证缓存、会话清理和 React 消费路径。
---

# Redux Toolkit feature

先读目标仓库的状态管理约定，并检查一个相邻 feature、store 注册入口、共享 API 和测试夹具。以实际依赖确定能否使用 RTK Query 或 listener middleware。

## 确定状态边界

- 按数据和行为的归属分域。检查共享范围、挂载周期、数据来源以及登出或换账号时的归属。
- 局部输入、展开和 hover 由组件或功能内 hook 管理。共享状态先核对仓库的现有数据源与更新入口。服务端实体沿用已有的查询缓存、slice 或其他权威来源。RTK Query 若只负责取数和刷新，继续从现有数据源的 selector 读取结果。
- 沿用项目的数据流。典型 Redux 分层中，service 封装网络或宿主桥接，store 编排状态和副作用，UI 通过项目的 hooks、selector 和 action 消费。

## 实现和验证

1. 识别已有模块的公开边界，优先复用现有 selector、action、查询与请求就绪条件。按需添加 reducer、异步动作、selector 或 endpoint，并注册实际新增的能力。
2. Reducer 保持纯计算。异步任务用已有的 thunk 或 middleware。订阅的所有者由实际生命周期决定，清理订阅并处理取消、重复提交和迟到响应。
3. 对组合或昂贵派生使用稳定 selector。区分未取数、加载、失败和已确认为空。使用 RTK Query 时确认触发和订阅确实存在，再按响应形状、影响的缓存键和并发语义选更新策略。
4. 密码、验证码和一次性凭据留在输入或服务边界。Redux 仅接收脱敏后的状态。使用异步 thunk 时检查 `meta.arg`、action、错误、缓存和日志均无凭据。
5. 按项目脚本验证 feature 行为、失败与重试、选择器结果、会话切换以及 UI 状态。缓存变更覆盖成功、失败和相关列表或详情视图。

- [分层、目录和会话规则](references/feature-patterns.md)用于规划 feature、写 reducer 和注册监听。
- [RTK Query 写法与测试](references/rtk-query.md)提供从请求适配、端点与 store 注册到 React 消费和会话隔离测试的完整示例。
