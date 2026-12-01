import { defineConfig, devices } from '@playwright/test'

/**
 * 端到端测试：跑在 Firebase 模拟器上（npm run test:e2e 会自动启动模拟器和 dev server）。
 */
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://127.0.0.1:5199',
    trace: 'off',
    timezoneId: 'Asia/Singapore',
    locale: 'zh-CN',
  },
  projects: [
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } }, testMatch: /(layout|zz-shots)\.spec/ },
  ],
  webServer: {
    command: 'npx vite --mode emulator --port 5199 --host 127.0.0.1 --strictPort',
    url: 'http://127.0.0.1:5199',
    reuseExistingServer: !process.env.CI,
  },
})
