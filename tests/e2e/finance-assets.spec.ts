import { expect, test } from '@playwright/test'
import { login, nav } from './helpers.ts'

test('记账连动资产：支出自动扣、记住账户、编辑调差额、删除还回去', async ({ page }) => {
  await login(page)
  // 先建一个现金账户 RM 100
  await nav(page, '资产').click()
  await page.getByRole('button', { name: '+ 添加' }).click()
  const add = page.getByRole('dialog', { name: '添加账户' })
  await add.getByRole('button', { name: '现金' }).click()
  await add.getByLabel('余额').fill('100')
  await add.getByRole('button', { name: '保存' }).click()
  await expect(page.getByTestId('net-worth')).toHaveText('RM 100.00')

  // 记一笔 RM 12.50，从现金付
  await nav(page, '记账').click()
  const accounts = page.getByRole('radiogroup', { name: '账户' })
  await expect(accounts.getByRole('radio', { name: '不记' })).toHaveAttribute('aria-checked', 'true')
  await page.getByLabel('金额').fill('12.50')
  await page.getByRole('radio', { name: /餐饮/ }).click()
  await accounts.getByRole('radio', { name: '现金' }).click()
  await page.getByRole('button', { name: '保存' }).click()
  await expect(page.getByText('已记录 餐饮 RM 12.50（现金）')).toBeVisible()
  // 下一笔默认还是现金
  await expect(accounts.getByRole('radio', { name: '现金' })).toHaveAttribute('aria-checked', 'true')
  await page.screenshot({ path: 'test-results/finance-account.png', fullPage: true })

  await nav(page, '资产').click()
  await expect(page.getByTestId('net-worth')).toHaveText('RM 87.50')

  // 编辑成 RM 20 → 余额 80
  await nav(page, '记账').click()
  await page.getByRole('link', { name: '记录', exact: true }).click()
  await expect(page.locator('.list-item').first()).toContainText('现金')
  await page.locator('.list-item').first().click()
  const edit = page.getByRole('dialog', { name: '编辑记录' })
  await expect(edit.getByRole('radio', { name: '现金' })).toHaveAttribute('aria-checked', 'true')
  await edit.getByLabel('金额').fill('20')
  await edit.getByRole('button', { name: '保存' }).click()
  await nav(page, '资产').click()
  await expect(page.getByTestId('net-worth')).toHaveText('RM 80.00')

  // 删除 → 还回 RM 100
  await nav(page, '记账').click()
  await page.getByRole('link', { name: '记录', exact: true }).click()
  page.once('dialog', (d) => d.accept())
  await page.locator('.list-item').first().click()
  await page.getByRole('dialog', { name: '编辑记录' }).getByRole('button', { name: '删除' }).click()
  await expect(page.getByText('没有记录')).toBeVisible()
  await nav(page, '资产').click()
  await expect(page.getByTestId('net-worth')).toHaveText('RM 100.00')
})
