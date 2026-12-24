# React 交互拆分案例

按需选读[编辑表单](#form)、[连续预览](#preview)、[任务进度](#tasks)或[多入口上传](#upload)。各例独立，使用 TypeScript、自动 JSX 转换和 React 18 及以上的 API。原生控件和文案仅演示行为，接入时沿用实际组件库、翻译和数据入口。文件路径表示示例边界。

<a id="form"></a>

## 编辑表单与草稿隔离

同一条记录刷新时保留输入。切换记录时，本例允许丢弃旧草稿。父级在编辑边界使用 `<NameEditor key={item.id} initialName={item.name} onSave={handleSave} />`，其中 `handleSave` 已绑定该记录。需要离开确认时，在切换前处理。避免每次收到新快照就用 Effect 重置输入。

本例在调用处把[命令结果](feature-composition.md#contract)转换为 `saved`、`failed`、`cancelled` 或 `skipped`。只有 `saved` 表示保存已确认。取消和条件阻止保留输入，不提示保存失败。这里约定抛出的异常均为尚未提示的明确失败。若结果可能待确认，沿用原命令的查询和恢复流程，确认前避免重复写入。保存期间锁定输入，跨视图同步和迟到写入仍由原命令负责。

```tsx
// NameEditor.tsx
import { memo, useRef, useState } from 'react'

export type SaveResult = 'saved' | 'failed' | 'cancelled' | 'skipped'

type NameEditorProps = {
  initialName: string
  onSave: (name: string) => Promise<SaveResult>
}

function NameEditor(props: NameEditorProps) {
  const { initialName, onSave } = props
  const [draft, setDraft] = useState(initialName)
  const [phase, setPhase] = useState<'idle' | 'saving' | 'failed' | 'saved'>('idle')
  const inFlight = useRef(false)
  const saving = phase === 'saving'

  async function save() {
    if (inFlight.current || !draft.trim()) return
    inFlight.current = true
    setPhase('saving')
    try {
      const result = await onSave(draft)
      switch (result) {
        case 'saved':
        case 'failed':
          setPhase(result)
          break
        case 'cancelled':
        case 'skipped':
          setPhase('idle')
          break
        default:
          setPhase('failed')
      }
    } catch {
      setPhase('failed')
    } finally {
      inFlight.current = false
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        void save()
      }}
    >
      <label>
        名称
        <input
          value={draft}
          readOnly={saving}
          onChange={(event) => {
            setDraft(event.currentTarget.value)
            setPhase('idle')
          }}
        />
      </label>
      <button type="submit" disabled={saving || !draft.trim()}>
        保存
      </button>
      {phase === 'failed' && <p role="alert">保存失败，修改仍保留</p>}
      {phase === 'saved' && <p role="status">已保存</p>}
    </form>
  )
}

export default memo(NameEditor)
```

**接入已有命令。** 保持实际命令签名，在调用处按契约转换。若已有 `Promise<void>` 只在保存成功时兑现，可用 `async (name) => { await save(name); return 'saved' }`。若返回布尔值且 `false` 代表未提示的明确失败，则用 `async (name) => (await save(name)) ? 'saved' : 'failed'`。不要把两种写法互换。

已有 Redux Toolkit 项目中，假设 `saveName` 是 `createAsyncThunk`，fulfilled 表示已保存，rejected 除跳过或已确认取消外都是明确失败。在调用方引入 `SaveResult`，复用项目已有的类型化 `dispatch` 和绑定当前记录的 `saveName`。

```ts
async function handleSave(name: string): Promise<SaveResult> {
  const action = await dispatch(saveName(name))
  if (saveName.fulfilled.match(action)) return 'saved'
  if (action.meta.condition) return 'skipped'
  if (action.meta.aborted) return 'cancelled'
  return 'failed'
}
```

这里假设中止确实代表取消。若只能确定中断了等待，交给原命令确认最终结果。若成功 action 的 payload 还能表示业务拒绝，需继续解析该字段。已有规范化结果的项目直接沿用，无需引入 Redux 或改变返回类型。

**验证与取舍。** 暂停保存后连续提交，确认只调用一次。分别模拟返回失败值、抛错和 rejected action，均不显示已保存，草稿仍可编辑并重试。跳过和确认取消不误报成功或失败。同 ID 刷新保留输入，切换到 B 后再释放 A 的回执，B 的输入和反馈不变。简单表单保留单文件，出现独立的校验、冲突处理或多个提交入口时再考虑提取 Hook。

<a id="preview"></a>

## 连续预览与一次应用

本例的“应用”同步写入外层本地状态并形成一步撤销记录。若每次拖动都写历史，撤销一次只能回到上一个采样点。将预览限定在当前控件，切换编辑对象时由父级按对象身份隔离。零是有效值。

```tsx
// OpacityEditor.tsx
import { memo, useState } from 'react'

type OpacityEditorProps = {
  value: number
  onApply: (value: number) => void
}

function OpacityEditor(props: OpacityEditorProps) {
  const { value, onApply } = props
  const [preview, setPreview] = useState<number | null>(null)
  const current = preview ?? value

  function apply() {
    if (preview === null) return
    onApply(preview)
    setPreview(null)
  }

  return (
    <fieldset
      onKeyDown={(event) => {
        if (event.key === 'Escape' && preview !== null) {
          event.stopPropagation()
          setPreview(null)
        }
      }}
    >
      <legend>不透明度</legend>
      <label>
        百分比
        <input
          type="range"
          min={0}
          max={100}
          value={current}
          onChange={(event) => setPreview(event.currentTarget.valueAsNumber)}
        />
      </label>
      <output>{current}%</output>
      <button type="button" onClick={apply} disabled={preview === null}>
        应用
      </button>
      <button type="button" onClick={() => setPreview(null)}>
        取消
      </button>
    </fieldset>
  )
}

export default memo(OpacityEditor)
```

**验证与取舍。** 从 80 拖到 20 再到 0，外层尚未写入。按 Esc 恢复当前外层值，再次调到 20 并应用，只写入一次。单个滑块无需 Hook。多个控件共享撤销和预览时再提取。远端保存应按原有乐观更新或等待确认策略处理预览，直接同步清空可能闪回旧值。自动保存项目保留原有提交时机。

<a id="tasks"></a>

## 独立任务的进度订阅

假设已有客户端进度源按 ID 通知，`read` 同步读取稳定的数字快照或 `undefined`，不会发起请求。`subscribe` 返回当前监听的释放函数。把所有行订阅集中到依赖整个 ID 数组的 Effect 中，删除 A 可能让 B 也重新订阅。这里由行订阅单项，父级只管顺序。

```tsx
// TaskQueue/TaskProgress.tsx
import { memo, useCallback, useSyncExternalStore } from 'react'

export type ProgressSource = {
  read: (id: string) => number | undefined
  subscribe: (id: string, notify: () => void) => () => void
}

type TaskProgressProps = { id: string; source: ProgressSource }

function TaskProgress(props: TaskProgressProps) {
  const { id, source } = props
  const subscribe = useCallback(
    (notify: () => void) => source.subscribe(id, notify),
    [id, source]
  )
  const progress = useSyncExternalStore(subscribe, () => source.read(id))
  return (
    <li>
      <label>
        任务 {id}
        <progress max={100} value={progress} />
      </label>
    </li>
  )
}

export default memo(TaskProgress)
```

```tsx
// TaskQueue/index.tsx
import { memo } from 'react'
import TaskProgress, { type ProgressSource } from './TaskProgress'

type TaskQueueProps = { ids: readonly string[]; source: ProgressSource }

function TaskQueue(props: TaskQueueProps) {
  const { ids, source } = props
  return (
    <ul>
      {ids.map((id) => (
        <TaskProgress key={id} id={id} source={source} />
      ))}
    </ul>
  )
}

export default memo(TaskQueue)
```

**验证与取舍。** 保持 `source` 引用稳定，更新 B、交换顺序再移除 A，B 进度不丢且无额外订阅。移除 A 仅退订 A，不取消任务。整个列表卸载后，本例活跃监听归零。服务端渲染需提供与首次客户端渲染一致的服务端快照。已有批量订阅时可按 ID 使用现有 Selector 或直接传值，无需另建进度源、Context 或逐行请求。

<a id="upload"></a>

## 两个上传入口与可替换反馈

表单上传选中的文件 A，工具栏可直接上传文件 B。同一实例一次只允许上传一个文件。若由表单独自执行防重并调用 `showBanner()`，工具栏会绕过防重，移除 Banner 还可能吞掉错误。改由共同入口协调操作，表单只根据本次结果决定是否清空自己。

本例切换业务范围时允许丢弃旧选择和反馈。调用方提供稳定的 `scopeKey`，例如多工作区内可重复的记录 ID 可用 `JSON.stringify([workspaceId, recordId])` 区分。`UploadPanel` 通过私有组件 `UploadSession` 将重置范围限定在 `useUpload` 和文件输入所在的子树，提示位置不参与身份计算。已有隔离机制或需要跨范围恢复草稿时，沿用[原有状态归属](state-and-lifecycle.md#scope)，无需强制重挂载。

本例 `upload` 已绑定当前业务范围，返回成功、明确拒绝或已确认取消。抛出的异常约定为明确失败且尚未提示。若可能出现结果未知，应由已有命令保留操作标识并核实结果，按[结果分类](feature-composition.md)适配。多个实例或跨窗口的并发约束也交给原操作层。

```ts
// UploadPanel/useUpload.ts
import { useRef, useState } from 'react'

export type Upload = (file: File) => Promise<'uploaded' | 'rejected' | 'cancelled'>
type Phase = 'idle' | 'pending' | 'rejected' | 'failed' | 'uploaded'

export function useUpload(upload: Upload) {
  const [phase, setPhase] = useState<Phase>('idle')
  const inFlight = useRef(false)

  async function submit(file: File) {
    if (inFlight.current) return false
    inFlight.current = true
    setPhase('pending')
    try {
      const result = await upload(file)
      setPhase(result === 'cancelled' ? 'idle' : result)
      return result === 'uploaded'
    } catch {
      setPhase('failed')
      return false
    } finally {
      inFlight.current = false
    }
  }

  return { phase, submit }
}
```

```tsx
// UploadPanel/UploadInput.tsx
import { memo } from 'react'

type UploadInputProps = {
  busy: boolean
  onUpload: (file: File) => Promise<boolean>
}

function UploadInput(props: UploadInputProps) {
  const { busy, onUpload } = props

  async function send(form: HTMLFormElement) {
    const input = form.elements.namedItem('attachment')
    if (!(input instanceof HTMLInputElement)) return
    const file = input.files?.[0]
    if (!file) return
    const uploaded = await onUpload(file)
    if (uploaded && input.files?.[0] === file) input.value = ''
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        void send(event.currentTarget)
      }}
    >
      <label>
        选择文件
        <input name="attachment" type="file" required disabled={busy} />
      </label>
      <button type="submit" disabled={busy}>
        上传所选文件
      </button>
    </form>
  )
}

export default memo(UploadInput)
```

```tsx
// UploadPanel/index.tsx
import { memo } from 'react'
import UploadInput from './UploadInput'
import { useUpload, type Upload } from './useUpload'

type UploadSessionProps = {
  upload: Upload
  quickFile: File
  notice?: 'above' | 'aside'
}

type UploadPanelProps = UploadSessionProps & { scopeKey: string }

function UploadPanel(props: UploadPanelProps) {
  const { scopeKey, ...session } = props
  return <UploadSession key={scopeKey} {...session} />
}

function UploadSession(props: UploadSessionProps) {
  const { upload, quickFile, notice } = props
  const { phase, submit } = useUpload(upload)
  const busy = phase === 'pending'
  const error = phase === 'rejected' && <p role="alert">文件未被接受，请检查后重试</p>

  return (
    <section aria-label="文件上传">
      {notice === 'above' && error}
      <UploadInput busy={busy} onUpload={submit} />
      <button type="button" disabled={busy} onClick={() => void submit(quickFile)}>
        快捷上传
      </button>
      {notice === 'aside' && error && <aside>{error}</aside>}
      {!notice && error}
      {phase === 'failed' && <p role="alert">上传失败，请重试</p>}
      {phase === 'uploaded' && <p role="status">已上传</p>}
    </section>
  )
}

export default memo(UploadPanel)
```

**验证与取舍。** 本例 `onUpload` 由调用方处理异常，布尔值仅表示是否可以清空本次文件。切换业务范围时按产品约定隔离草稿和在途结果，移动提示时保持同一输入实例。单一入口且无独立反馈时，一个表单即可。

| 操作 | 预期 |
| --- | --- |
| 单独渲染输入组件，传入返回 `false` 的动作 | 保留文件，无需专用 Provider |
| 同一轮连续触发表单与快捷操作 | 只执行一次，结算后两处恢复可用 |
| 表单选 A，快捷上传 B 成功 | 只提交 B，A 仍在表单内 |
| 表单收到拒绝，提示从上方移到侧栏，再去掉专用位置 | 始终只有一处反馈，最后显示行内提示，文件节点保持挂载 |
| 在范围 A 上传时切至 B，选择新文件并开始上传，再释放 A 的回执 | B 首次显示时不继承 A 的选择和锁。A 的成功、拒绝或异常都不改变 B 的输入、提示和进行中状态 |
| A → B → A 后，第一轮 A 的失败才到达 | 新会话不显示旧错误。后台结算仍由原操作层按范围和请求身份处理 |
| 抛出异常、确认取消、再次提交成功 | 分别显示一次兜底、保留文件且不报错、清空本次文件 |
