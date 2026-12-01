import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { login, nav } from './helpers.ts'

test('记账：3 秒内记一笔、统计、预算提醒、搜索、编辑、删除、导出 CSV', async ({ page }) => {
  await login(page)
  await nav(page, '记账').click()
  const amount = page.getByLabel('金额')
  await expect(amount).toBeFocused()
  // 默认类别会在首次打开时建立
  await expect(page.getByRole('radio', { name: /餐饮/ })).toBeVisible()

  // 快速记账：金额 → 类别 → 保存
  const t0 = Date.now()
  await amount.fill('12.50')
  await page.getByRole('radio', { name: /餐饮/ }).click()
  await page.getByRole('button', { name: '保存' }).click()
  await expect(page.getByText('已记录 餐饮 RM 12.50')).toBeVisible()
  expect(Date.now() - t0).toBeLessThan(3000)
  await expect(amount).toHaveValue('')
  await expect(amount).toBeFocused()

  // 再记一笔支出 + 一笔收入
  await amount.fill('8')
  await page.getByRole('radio', { name: /交通/ }).click()
  // 选好类别后焦点自动移到「保存」，按 Enter 即保存
  await expect(page.getByRole('button', { name: '保存' })).toBeFocused()
  await page.keyboard.press('Enter')
  await page.getByRole('radio', { name: '收入' }).click()
  await amount.fill('1000')
  await page.getByRole('radio', { name: /薪水/ }).click()
  await page.getByRole('button', { name: '保存' }).click()

  const stats = page.locator('.stat-grid').first()
  await expect(stats).toContainText('RM 20.50')
  await expect(stats).toContainText('RM 1,000.00')

  // 预算：总预算 RM 15 → 超支提醒
  await page.getByRole('link', { name: '预算', exact: true }).click()
  await page.getByLabel('每月总支出预算 (RM)').fill('15')
  await page.getByRole('button', { name: '保存预算' }).click()
  await expect(page.getByText('本月使用情况')).toBeVisible()
  await page.getByRole('link', { name: '记一笔', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('本月总预算已超支 RM 5.50')

  await page.screenshot({ path: 'test-results/finance-quick-add.png', fullPage: true })
  // 统计页
  await page.getByRole('link', { name: '统计', exact: true }).click()
  await expect(page.getByText('支出类别')).toBeVisible()
  await expect(page.locator('.recharts-pie')).toBeVisible()
  await page.waitForTimeout(600)
  await page.screenshot({ path: 'test-results/finance-stats.png', fullPage: true })
  await expect(page.getByText('近 6 个月趋势')).toBeVisible()

  // 记录：搜索、编辑、删除
  await page.getByRole('link', { name: '记录', exact: true }).click()
  await page.getByLabel('搜索记录').fill('交通')
  await expect(page.locator('.list-item')).toHaveCount(1)
  await page.locator('.list-item').first().click()
  const dialog = page.getByRole('dialog', { name: '编辑记录' })
  await dialog.getByLabel('金额').fill('9.90')
  await dialog.getByLabel('备注').fill('LRT')
  await dialog.getByRole('button', { name: '保存' }).click()
  await page.getByLabel('搜索记录').fill('lrt')
  await expect(page.locator('.list-item')).toHaveCount(1)
  await expect(page.locator('.list-item').first()).toContainText('-RM 9.90')

  // 导出 CSV
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: '导出 CSV' }).click()])
  const csv = await readFile((await download.path())!, 'utf8')
  expect(csv).toContain('日期,类型,类别,金额 (RM),备注')
  expect(csv).toContain('交通,-9.9,LRT')

  // 删除
  page.once('dialog', (d) => d.accept())
  await page.locator('.list-item').first().click()
  await page.getByRole('dialog', { name: '编辑记录' }).getByRole('button', { name: '删除' }).click()
  await expect(page.getByText('没有记录')).toBeVisible()

  // 首页 dashboard 显示本月支出
  await nav(page, '首页').click()
  await expect(page.getByTestId('month-expense')).toHaveText('RM 12.50')
})

test('记账：自定义类别', async ({ page }) => {
  await login(page)
  await page.goto('/#/finance/categories')
  await expect(page.getByRole('textbox', { name: '名称', exact: true }).first()).toHaveValue('餐饮')
  await page.getByRole('radio', { name: '咖啡', exact: true }).click()
  await page.getByLabel('类别名称').fill('咖啡')
  await page.getByRole('button', { name: '新增' }).click()
  await expect(page.getByRole('textbox', { name: '名称', exact: true }).last()).toHaveValue('咖啡')
  await page.getByRole('link', { name: '记一笔', exact: true }).click()
  await expect(page.getByRole('radio', { name: /咖啡/ })).toBeVisible()
})
