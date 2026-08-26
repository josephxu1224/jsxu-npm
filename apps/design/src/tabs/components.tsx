import { useState } from 'react'
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Switch,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@jsxu/design/components'
import { ChevronDownIcon, SpinnerIcon } from '@jsxu/design/icons'
import { Section } from '../app'

const VARIANTS = [
  'default',
  'secondary',
  'outline',
  'ghost',
  'destructive',
  'link',
] as const
const SIZES = ['xs', 'sm', 'default', 'lg'] as const

export function ComponentsTab() {
  const [notify, setNotify] = useState(true)

  return (
    <>
      <Section title="Button">
        <div className="space-y-4">
          {VARIANTS.map((variant) => (
            <div key={variant} className="flex flex-wrap items-center gap-3">
              <code className="text-muted-foreground w-24 text-xs">
                {variant}
              </code>
              {SIZES.map((size) => (
                <Button key={size} variant={variant} size={size}>
                  按钮 {size}
                </Button>
              ))}
              <Button variant={variant} disabled>
                <SpinnerIcon className="animate-spin" /> 加载中
              </Button>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Switch">
        <div className="flex flex-wrap items-center gap-8">
          <label className="flex items-center gap-2.5 text-sm">
            <Switch checked={notify} onCheckedChange={setNotify} />
            接收通知（{notify ? '开' : '关'}）
          </label>
          <label className="flex items-center gap-2.5 text-sm">
            <Switch defaultChecked />
            非受控
          </label>
          <label className="text-muted-foreground flex items-center gap-2.5 text-sm">
            <Switch disabled />
            禁用
          </label>
          <label className="text-muted-foreground flex items-center gap-2.5 text-sm">
            <Switch disabled defaultChecked />
            禁用（开）
          </label>
        </div>
      </Section>

      <Section title="Tooltip">
        <div className="flex flex-wrap gap-3">
          {(['top', 'right', 'bottom', 'left'] as const).map((side) => (
            <Tooltip key={side}>
              <TooltipTrigger asChild>
                <Button variant="ghost">{side}</Button>
              </TooltipTrigger>
              <TooltipContent side={side}>我从 {side} 弹出</TooltipContent>
            </Tooltip>
          ))}
        </div>
      </Section>

      <Section title="Popover">
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline">打开 Popover</Button>
          </PopoverTrigger>
          <PopoverContent>
            <div className="space-y-2 text-sm">
              <h3 className="font-medium">浮层标题</h3>
              <p className="text-muted-foreground">
                官方 Popover，点击外部或 Esc 关闭。
              </p>
            </div>
          </PopoverContent>
        </Popover>
      </Section>

      <Section title="Dialog">
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="destructive">删除数据</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>确认删除？</DialogTitle>
              <DialogDescription>
                此操作不可撤销，数据删除后无法恢复。
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="ghost">取消</Button>
              </DialogClose>
              <DialogClose asChild>
                <Button variant="destructive">确认删除</Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </Section>

      <Section title="DropdownMenu">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="secondary">
              我的账户 <ChevronDownIcon size={14} />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuLabel>josephxu</DropdownMenuLabel>
            <DropdownMenuItem>
              个人设置
              <DropdownMenuShortcut>⌘,</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem>API Keys</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled>团队管理（未开通）</DropdownMenuItem>
            <DropdownMenuItem variant="destructive">退出登录</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </Section>
    </>
  )
}
