import { defineConfig } from 'tsup'

export default defineConfig({
  entry: {
    'icons/index': 'src/icons/index.tsx',
    'components/index': 'src/components/index.ts',
    'utils/index': 'src/utils/index.ts',
  },
  format: ['esm'],
  dts: true,
  clean: true,
  external: ['react', 'react-dom'],
  banner: { js: '"use client";' },
})
