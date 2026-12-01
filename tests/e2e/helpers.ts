import { expect, type Page } from '@playwright/test'

/** 每个测试用不同的模拟器帐号，数据互不影响 */
export async function login(page: Page) {
  const email = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@example.com`
  await page.goto('/')
  await page.evaluate((e) => localStorage.setItem('my-hub:e2e-email', e), email)
  await page.getByRole('button', { name: '模拟器测试登录' }).click()
  await expect(page.getByRole('navigation', { name: '主导航' })).toBeVisible()
  return email
}

export function nav(page: Page, name: string) {
  return page.getByRole('navigation', { name: '主导航' }).getByRole('link', { name })
}
