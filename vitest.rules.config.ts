import { defineConfig } from 'vitest/config'

// 安全规则测试：需要模拟器在运行 → npm run test:rules
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/rules/**/*.test.ts'],
    testTimeout: 20000,
  },
})
