import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { login, nav } from './helpers.ts'

test('布局、深色模式、全局备份导出/导入', async ({ page }, info) => {
  await login(page)
  const navBox = await page.getByRole('navigation', { name: '主导航' }).boundingBox()
  const vp = page.viewportSize()!
  if (info.project.name === 'mobile') {
    // 手机：底部导航
    expect(navBox!.y + navBox!.height).toBeGreaterThan(vp.height - 2)
    expect(navBox!.width).toBeGreaterThan(vp.width - 2)
  } else {
    // 电脑：左侧边栏
    expect(navBox!.x).toBe(0)
    expect(navBox!.height).toBeGreaterThan(vp.height - 2)
    expect(navBox!.width).toBeLessThan(300)
  }

  // dashboard 卡片
  await expect(page.getByText('今天的 Todo')).toBeVisible()
  await expect(page.getByText('本月支出')).toBeVisible()
  await expect(page.getByText('把银行、股票户口加进来，就能看到总资产')).toBeVisible()

  // 先记一笔，让备份有数据
  await nav(page, '记账').click()
  await page.getByLabel('金额').fill('5')
  await page.getByRole('radio', { name: /餐饮/ }).click()
  await page.getByRole('button', { name: '保存' }).click()
  await expect(page.locator('.stat-grid').first()).toContainText('RM 5.00')

  // 深色模式
  await nav(page, '设置').click()
  await page.getByRole('radio', { name: '深色' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

  // 全局备份导出
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: '导出 JSON' }).click()])
  const path = (await download.path())!
  const backup = JSON.parse(await readFile(path, 'utf8'))
  expect(backup.format).toBe('my-hub-backup')
  expect(backup.collections.finance_transactions).toHaveLength(1)
  expect(backup.collections.finance_categories.length).toBeGreaterThan(5)
  expect(Object.keys(backup.collections)).toEqual(expect.arrayContaining(['todo_tasks', 'todo_projects', 'finance_budgets', 'core_settings', 'assets_accounts', 'assets_snapshots', 'study_settings']))

  // 修改备份里的金额再导入 → 覆盖
  backup.collections.finance_transactions[0].amountCents = 4200
  page.once('dialog', (d) => d.accept())
  await page.getByTestId('backup-file').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) })
  await expect(page.getByText(/已导入 \d+ 笔数据/)).toBeVisible()
  await nav(page, '首页').click()
  await expect(page.getByTestId('month-expense')).toHaveText('RM 42.00')

  await page.screenshot({ path: `test-results/home-${info.project.name}-dark.png`, fullPage: true })
})
