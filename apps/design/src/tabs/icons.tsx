import * as Icons from '@jsxu/design/icons'
import type { IconProps } from '@jsxu/design/icons'
import { Section } from '../app'

// 自动遍历 icons 入口的全部导出，新增图标零改动出现在这里
const entries = Object.entries(Icons).filter(
  ([name, value]) => /^[A-Z].*Icon$/.test(name) && typeof value === 'function',
) as [string, (props: IconProps) => React.ReactNode][]

export function IconsTab() {
  return (
    <>
      <Section title={`全部图标（${entries.length}）`}>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {entries.map(([name, Icon]) => (
            <div
              key={name}
              className="flex flex-col items-center gap-2 rounded-md border border-border p-4 hover:bg-accent"
            >
              <Icon size={22} />
              <code className="text-[11px] text-muted-foreground">{name}</code>
            </div>
          ))}
        </div>
      </Section>

      <Section title="尺寸与着色">
        <div className="flex items-end gap-6">
          {[14, 18, 24, 32, 48].map((size) => (
            <div key={size} className="flex flex-col items-center gap-1.5">
              <Icons.ArrowRightIcon size={size} className="text-primary" />
              <code className="text-[11px] text-muted-foreground">{size}px</code>
            </div>
          ))}
          <Icons.CheckIcon size={32} className="text-primary" />
          <Icons.XIcon size={32} className="text-destructive" />
          <Icons.SpinnerIcon size={32} className="animate-spin text-muted-foreground" />
        </div>
      </Section>
    </>
  )
}
