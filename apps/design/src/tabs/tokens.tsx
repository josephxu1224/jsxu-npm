import { Section } from '../app'
import { radiusBase, semanticColors } from '../theme-data'

const RADIUS_STEPS = [
  ['sm', 'rounded-sm'],
  ['md', 'rounded-md'],
  ['lg', 'rounded-lg'],
  ['xl', 'rounded-xl'],
  ['2xl', 'rounded-2xl'],
  ['4xl', 'rounded-4xl'],
] as const

function Swatch({ value, className }: { value: string; className?: string }) {
  return (
    <div
      className={`h-10 rounded-md border border-border ${className ?? ''}`}
      style={{ background: value }}
    />
  )
}

export function TokensTab() {
  return (
    <>
      <Section title="语义色（随明暗模式翻转）" className="p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-muted-foreground">
              <th className="p-3 font-medium">token</th>
              <th className="p-3 font-medium">light</th>
              <th className="p-3 font-medium">dark</th>
            </tr>
          </thead>
          <tbody>
            {semanticColors.map(({ name, light, dark }) => (
              <tr key={name} className="border-b border-border last:border-0">
                <td className="p-3 font-mono text-xs">--{name}</td>
                {[light, dark].map((value, i) => (
                  <td key={i} className="p-3">
                    <div className="flex items-center gap-2.5">
                      <Swatch value={value} className="w-14 shrink-0" />
                      <code className="text-[11px] text-muted-foreground">
                        {value}
                      </code>
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title={`圆角（--radius: ${radiusBase} 派生）`}>
        <div className="flex flex-wrap gap-6">
          {RADIUS_STEPS.map(([name, cls]) => (
            <div key={name} className="space-y-1.5 text-center">
              <div
                className={`flex h-20 w-28 items-center justify-center border border-border bg-muted ${cls}`}
              />
              <div className="font-mono text-xs">rounded-{name}</div>
            </div>
          ))}
        </div>
      </Section>
    </>
  )
}
