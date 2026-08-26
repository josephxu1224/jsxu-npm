// 从 theme.css 源文件解析 token，预览页与真实定义永远同步
import themeCss from '../../../packages/design/src/tailwindcss/theme.css?raw'

function extractBlock(css: string, header: RegExp): string {
  const start = css.search(header)
  if (start === -1) return ''
  const open = css.indexOf('{', start)
  let depth = 0
  for (let i = open; i < css.length; i++) {
    if (css[i] === '{') depth++
    else if (css[i] === '}' && --depth === 0) return css.slice(open + 1, i)
  }
  return ''
}

function parseVars(block: string): Record<string, string> {
  const vars: Record<string, string> = {}
  for (const m of block.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) {
    vars[m[1]] = m[2].replace(/\s+/g, ' ').trim()
  }
  return vars
}

export const lightVars = parseVars(extractBlock(themeCss, /:root \{/))
export const darkVars = parseVars(extractBlock(themeCss, /\.dark \{/))

/** 基础圆角值（shadcn 契约：其余档位由 --radius 派生） */
export const radiusBase = lightVars['radius']

/** 语义色 token（明暗两份取值），排除 --radius 等非颜色变量 */
export const semanticColors = Object.keys(lightVars)
  .filter((name) => name !== 'radius')
  .map((name) => ({
    name,
    light: lightVars[name],
    dark: darkVars[name] ?? lightVars[name],
  }))
