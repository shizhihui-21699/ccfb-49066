import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  // 相对路径，保证构建产物可以脱离服务器直接打开
  base: './',
  plugins: [react(), viteSingleFile()],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 4000,
  },
  test: {
    globals: true,
    environment: 'node',
  },
})
