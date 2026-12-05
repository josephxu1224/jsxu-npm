# RTK Query 实现参考

## 读取与派生

已有 API slice 以项目规定的方式提供 baseQuery、认证和错误形状。将新增 endpoint 注入相同 API slice，除非保留独立缓存确实有业务理由。

当组件直接需要查询结果时，使用项目的查询 hook。需要在 selector 组合多域数据时，固定参数的 `endpoints.getItem.select(arg)` 在模块级创建一次。动态参数使用稳定的 selector 实例或项目已有的选择方式，避免在每次 selector 计算中重新创建实例。

```ts
const selectItemsResult = itemsApi.endpoints.getItems.select(undefined)

export const selectItemsSummary = createSelector(selectItemsResult, (query) => ({
  status: query.status,
  items: query.data ?? [],
}))
```

调用方使用查询 hook 或应用已存在的订阅启动请求。selector 只读取缓存。依赖认证、配置或参数的查询按项目方式使用 `skip` 或 `skipToken`。展示时保留状态和数据的区别，按是否已有上次结果决定刷新期间的界面。

## 写入后的缓存

- 服务端返回完整权威快照、受影响的缓存键可精确定位时，可在成功后用缓存更新工具回填。
- 写入影响多条筛选结果、排序、列表总量或难以确定的派生字段时，按项目约定做定向失效，让相关视图重取。按实际参数更新 list 和 detail，避免只更新一个入口。
- 低风险、可撤销的即时操作适合乐观更新。保存、删除等操作按交互风险选择。处理 `queryFulfilled` 的拒绝并验证失败回退。连续 mutation 修改同一份缓存时，评估补丁回滚是否会覆盖后一次结果，必要时改为成功后更新或失败后重新取数。

## 回归验证

覆盖 endpoint 的参数与返回形状、跳过条件、请求完成和失败、受影响视图更新、重叠写入、会话切换和缓存清理。测试读写同一缓存键，避免用错误参数给命中了不同键的 selector 制造假数据。
