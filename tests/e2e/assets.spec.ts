import { expect, test } from '@playwright/test'
import { login, nav } from './helpers.ts'

test('资产：添加账户、美元自动换 RM、更新余额、负债、手动汇率、首页卡片', async ({ page }) => {
  // 汇率 API 用假数据：1 USD = 4.4 RM
  await page.route(/frankfurter\.app|open\.er-api\.com/, (r) =>
    r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ base: 'USD', rates: { MYR: 4.4 } }) }),
  )
  await login(page)
  await nav(page, '资产').click()
  await expect(page.getByText('还没有账户')).toBeVisible()

  // 银行 RM 5,000（用快速模板）
  await page.getByRole('button', { name: '+ 添加' }).click()
  let dialog = page.getByRole('dialog', { name: '添加账户' })
  await dialog.getByRole('button', { name: '银行' }).click()
  await dialog.getByLabel('余额').fill('5,000')
  await dialog.getByRole('button', { name: '保存' }).click()
  await expect(page.getByTestId('net-worth')).toHaveText('RM 5,000.00')

  // 美股 US$1,000 → 自动抓汇率 → +RM 4,400
  await page.getByRole('button', { name: '+ 添加' }).click()
  dialog = page.getByRole('dialog', { name: '添加账户' })
  await dialog.getByRole('button', { name: '美股' }).click()
  await expect(dialog.getByRole('radio', { name: 'US$' })).toHaveAttribute('aria-checked', 'true')
  await dialog.getByLabel('余额').fill('1000')
  await dialog.getByRole('button', { name: '保存' }).click()
  await expect(page.getByTestId('fx')).toContainText('1 USD = 4.4000 RM · 自动')
  await expect(page.getByTestId('net-worth')).toHaveText('RM 9,400.00')
  await expect(page.getByText('≈ RM 4,400.00')).toBeVisible()

  // Maybank 股票 RM 3,000，再更新成 RM 3,200
  await page.getByRole('button', { name: '+ 添加' }).click()
  dialog = page.getByRole('dialog', { name: '添加账户' })
  await dialog.getByRole('button', { name: 'Maybank 股票' }).click()
  await dialog.getByLabel('余额').fill('3000')
  await dialog.getByRole('button', { name: '保存' }).click()
  await expect(page.getByTestId('net-worth')).toHaveText('RM 12,400.00')
  await page.locator('.list-item', { hasText: 'Maybank 股票' }).click()
  dialog = page.getByRole('dialog', { name: '更新账户' })
  await expect(dialog.getByLabel('余额')).toBeFocused()
  await dialog.getByLabel('余额').fill('3200')
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('net-worth')).toHaveText('RM 12,600.00')

  // 信用卡负债 RM 600 → 扣掉
  await page.getByRole('button', { name: '+ 添加' }).click()
  dialog = page.getByRole('dialog', { name: '添加账户' })
  await dialog.getByRole('button', { name: '信用卡' }).click()
  await dialog.getByLabel('欠款').fill('600')
  await dialog.getByRole('button', { name: '保存' }).click()
  await expect(page.getByTestId('net-worth')).toHaveText('RM 12,000.00')
  await expect(page.getByText('资产 RM 12,600.00 · 负债 RM 600.00')).toBeVisible()

  // 分布 & 每月变化图
  await expect(page.getByRole('heading', { name: '分布' })).toBeVisible()
  await expect(page.getByRole('heading', { name: '每月变化' })).toBeVisible()
  await expect(page.getByText('下个月再更新一次余额')).toBeVisible()

  // 手动汇率 4.5 → 美股 = RM 4,500
  await page.getByRole('button', { name: '改汇率' }).click()
  dialog = page.getByRole('dialog', { name: '美元汇率' })
  await dialog.getByLabel('1 USD = ? RM').fill('4.5')
  await dialog.getByRole('button', { name: '用这个汇率（手动）' }).click()
  await expect(page.getByTestId('fx')).toContainText('1 USD = 4.5000 RM · 手动')
  await expect(page.getByTestId('net-worth')).toHaveText('RM 12,100.00')
  await page.waitForTimeout(500)
  await page.screenshot({ path: 'test-results/assets.png', fullPage: true })

  // 删除信用卡
  page.once('dialog', (d) => d.accept())
  await page.locator('.list-item', { hasText: '信用卡' }).click()
  await page.getByRole('dialog', { name: '更新账户' }).getByRole('button', { name: '删除' }).click()
  await expect(page.getByTestId('net-worth')).toHaveText('RM 12,700.00')

  // 首页卡片
  await nav(page, '首页').click()
  await expect(page.getByTestId('dash-net-worth')).toHaveText('RM 12,700.00')
})
