import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// 测试环境下把 server-only 换成空实现，否则业务模块无法被导入
const serverOnlyStub = fileURLToPath(
  new URL('./tests/stubs/server-only.ts', import.meta.url),
)

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
    alias: {
      'server-only': serverOnlyStub,
    },
  },
  test: {
    // 默认 node 环境：绝大多数测试不需要 DOM，只有组件测试单独声明 jsdom
    environment: 'node',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
  },
})