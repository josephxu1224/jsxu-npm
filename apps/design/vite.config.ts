import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const designSrc = (path: string) =>
  fileURLToPath(new URL(`../../packages/design/src/${path}`, import.meta.url))

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    // 直连 design 源码而非 dist：改组件/token 即时热更新，构建也不依赖 tsup 产物
    alias: [
      { find: '@jsxu/design/components', replacement: designSrc('components/index.ts') },
      { find: '@jsxu/design/icons', replacement: designSrc('icons/index.tsx') },
      { find: '@jsxu/design/utils', replacement: designSrc('lib/utils.ts') },
      // shadcn 生成的组件内部用 "@/..." 引用 design 包源码
      { find: /^@\//, replacement: designSrc('') },
    ],
  },
})
