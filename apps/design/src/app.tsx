import { useState } from 'react'
import { TooltipProvider } from '@jsxu/design/components'
import { MoonIcon, SunIcon } from '@jsxu/design/icons'
import { cn } from '@jsxu/design/utils'
import { ComponentsTab } from './tabs/components'
import { IconsTab } from './tabs/icons'
import { TokensTab } from './tabs/tokens'

const TABS = [
  { id: 'tokens', label: 'Tokens', view: TokensTab },
  { id: 'components', label: 'Components', view: ComponentsTab },
  { id: 'icons', label: 'Icons', view: IconsTab },
] as const

type TabId = (typeof TABS)[number]['id']

function initialTab(): TabId {
  const hash = location.hash.slice(1)
  return TABS.some((t) => t.id === hash) ? (hash as TabId) : 'tokens'
}

function ThemeToggle() {
  const [dark, setDark] = useState(() =>
    document.documentElement.classList.contains('dark'),
  )
  const toggle = () => {
    const next = !dark
    setDark(next)
    document.documentElement.classList.toggle('dark', next)
    localStorage.theme = next ? 'dark' : 'light'
  }
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="切换明暗模式"
      className={cn(
        'inline-flex size-8 items-center justify-center rounded-md text-muted-foreground',
        'hover:bg-accent hover:text-accent-foreground',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
      )}
    >
      {dark ? <SunIcon size={16} /> : <MoonIcon size={16} />}
    </button>
  )
}

export function App() {
  const [tab, setTab] = useState<TabId>(initialTab)
  const ActiveView = TABS.find((t) => t.id === tab)!.view

  return (
    <TooltipProvider>
      <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-6 px-6">
          <h1 className="font-mono text-sm font-semibold">@jsxu/design</h1>
          <nav className="flex gap-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id)
                  history.replaceState(null, '', `#${t.id}`)
                }}
                className={cn(
                  'rounded-md px-3 py-1.5 text-sm transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  tab === t.id
                    ? 'bg-accent font-medium text-accent-foreground'
                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                )}
              >
                {t.label}
              </button>
            ))}
          </nav>
          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl space-y-10 px-6 py-10">
        <ActiveView />
      </main>
    </TooltipProvider>
  )
}

export function Section({
  title,
  children,
  className,
}: {
  title: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-base font-semibold">{title}</h2>
      <div
        className={cn(
          'rounded-xl border border-border bg-card p-6 shadow-sm',
          className,
        )}
      >
        {children}
      </div>
    </section>
  )
}
