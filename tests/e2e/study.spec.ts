import { expect, test } from '@playwright/test'
import { login, nav } from './helpers.ts'

const pad = (n: number) => String(n).padStart(2, '0')
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const daysAgo = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return ymd(d)
}

test('学习：读 GitHub 贡献图，显示连续天数、热力图、最近提交，可改用户名', async ({ page }) => {
  // 假数据：今天 3 次、昨天 2 次、前天 1 次（连续 3 天），10 天前 5 次
  const counts: Record<string, number> = { [daysAgo(0)]: 3, [daysAgo(1)]: 2, [daysAgo(2)]: 1, [daysAgo(10)]: 5 }
  const contribLogins: string[] = []
  await page.route(/github-contributions-api\.jogruber\.de/, (r) => {
    contribLogins.push(new URL(r.request().url()).pathname.split('/').pop()!)
    const contributions = Array.from({ length: 365 }, (_, i) => {
      const date = daysAgo(364 - i)
      return { date, count: counts[date] ?? 0, level: 0 }
    })
    return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ total: {}, contributions }) })
  })
  await page.route(/api\.github\.com\/search\/commits/, (r) =>
    r.fulfill({
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({
        total_count: 1,
        items: [{ html_url: 'https://github.com/me/notes/commit/abc', repository: { full_name: 'me/notes' }, commit: { message: '学完第三章\n\n详细', author: { date: new Date().toISOString() } } }],
      }),
    }),
  )

  await login(page)
  // 首页卡片
  await expect(page.getByTestId('dash-study-streak')).toHaveText('3')

  await nav(page, '学习').click()
  await page.getByRole('navigation', { name: '学习' }).getByRole('link', { name: 'GitHub' }).click()
  await expect(page.getByTestId('study-streak')).toHaveText('3 天')
  await expect(page.getByTestId('study-year')).toHaveText('11 次')
  await expect(page.getByTestId('study-today')).toContainText('今天提交了 3 次')
  await expect(page.getByText('学完第三章')).toBeVisible()
  await expect(page.getByText('notes · 刚刚')).toBeVisible()

  // 点热力图格子看那天的次数
  await page.locator(`[data-date="${daysAgo(10)}"]`).click()
  await expect(page.getByTestId('study-selected')).toContainText('5 次提交')
  await page.waitForTimeout(300)
  await page.screenshot({ path: 'test-results/study.png', fullPage: true })

  // 设置：每周目标 3 天、换用户名 → 重新抓
  await page.getByRole('button', { name: '设置' }).click()
  const dialog = page.getByRole('dialog', { name: 'GitHub 设置' })
  await dialog.getByLabel('GitHub 用户名').fill('someone-else')
  await dialog.getByRole('radio', { name: '3 天' }).click()
  await dialog.getByRole('button', { name: '保存' }).click()
  await expect(page.getByText('GitHub：someone-else')).toBeVisible()
  await expect(page.getByTestId('study-week-goal')).toContainText('/ 3 天')
  expect(contribLogins).toContain('someone-else')
})

test('学习：课程进度，点一下完成、改日期、编辑清单、推送预览', async ({ page }) => {
  await login(page)
  // 首页卡片：默认 Linux 计划
  await expect(page.getByTestId('dash-plan-week')).toHaveText('0/4')

  await nav(page, '学习').click()
  await expect(page.getByTestId('plan-next')).toHaveText('下一课：L1')
  await expect(page.getByText('apt, nano, YAML/JSON')).toBeVisible()

  // 点一下完成 L1（今天）
  await page.getByRole('checkbox', { name: '完成 L1', exact: true }).click()
  await expect(page.getByTestId('plan-week')).toHaveText('1/4')
  await expect(page.getByTestId('plan-next')).toHaveText('下一课：L2')
  await expect(page.getByText('完成于 今天')).toBeVisible()
  await expect(page.getByTestId('plan-preview')).toContainText('本周 1/4 课')

  // 改清单：L1 保留完成状态，L2 有标题；目标改 3 课
  await page.getByRole('button', { name: '编辑课程' }).click()
  const dialog = page.getByRole('dialog', { name: '编辑课程' })
  await dialog.getByRole('radio', { name: '3 课' }).click()
  const box = dialog.getByLabel(/课程清单/)
  await expect(box).toHaveValue(/^L1\nL2\n/)
  await box.fill('L1 – 文件系统\nL2 - 权限与用户\nL3 进程\nL6 – apt, nano, YAML/JSON')
  await dialog.getByRole('button', { name: '保存' }).click()
  await expect(page.getByTestId('plan-week')).toHaveText('1/3')
  await expect(page.getByTestId('plan-next')).toHaveText('下一课：L2 – 权限与用户')
  await expect(page.getByRole('checkbox', { name: '完成 L1', exact: true })).toBeChecked()

  // 点课程名：取消完成
  await page.getByRole('button', { name: /L1 文件系统/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: '取消完成' }).click()
  await expect(page.getByTestId('plan-week')).toHaveText('0/3')
  await expect(page.getByRole('checkbox', { name: '每天 18:30 推送' })).toBeVisible()
  await page.waitForTimeout(300)
  await page.screenshot({ path: 'test-results/study-plan.png', fullPage: true })

  await page.goto('/#/')
  await expect(page.getByTestId('dash-plan-week')).toHaveText('0/3')
})
