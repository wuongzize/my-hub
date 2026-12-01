import { expect, test } from '@playwright/test'
import { login, nav } from './helpers.ts'

test('Todo：新增、项目、优先级、子任务、重复任务、各视图', async ({ page }) => {
  await login(page)
  await nav(page, 'Todo').click()

  // 快速新增（默认今天）
  await page.getByLabel('新增任务').fill('交功课')
  await page.keyboard.press('Enter')
  const item = page.locator('.task-item', { hasText: '交功课' })
  await expect(item).toBeVisible()

  // 编辑：项目、优先级、每天重复、子任务、提醒
  await item.locator('.task-main').click()
  await page.screenshot({ path: 'test-results/todo-today.png' })
  const dlg = page.getByRole('dialog', { name: '编辑任务' })
  await dlg.getByLabel('时间').fill('20:00')
  await dlg.getByLabel('项目').selectOption({ label: '学业' })
  await dlg.getByLabel('优先级').selectOption({ label: 'P1 紧急' })
  await dlg.getByLabel('重复').selectOption('daily')
  await dlg.getByLabel('新增子任务').fill('写报告')
  await dlg.getByLabel('新增子任务').press('Enter')
  await dlg.getByLabel('新增提醒').selectOption({ label: '截止30 分钟前' })
  await expect(dlg.getByText('🔔 30 分钟前')).toBeVisible()
  await page.screenshot({ path: 'test-results/todo-editor.png', fullPage: true })
  await dlg.getByRole('button', { name: '保存' }).click()

  await expect(item).toContainText('🔁 每天')
  await expect(item).toContainText('☑ 0/1')
  await expect(item).toContainText('# 学业')

  // 完成重复任务 → 自动建立明天的
  await item.getByRole('checkbox').click()
  await expect(page.getByText('🔁 下一次：明天')).toBeVisible()
  await expect(page.getByText('今天没有任务，休息一下吧')).toBeVisible()

  await page.getByRole('link', { name: '即将到期' }).click()
  await expect(page.getByRole('heading', { name: '明天' })).toBeVisible()
  await expect(page.locator('.task-item', { hasText: '交功课' })).toContainText('⏰ 20:00')

  await page.getByRole('link', { name: '已完成' }).click()
  await expect(page.locator('.task-item', { hasText: '交功课' })).toBeVisible()

  // 按项目：默认四个项目
  await page.getByRole('link', { name: '按项目' }).click()
  for (const p of ['学业', 'LI', '游戏', '学习计划', '收件箱']) {
    await expect(page.locator('.card-head h2', { hasText: p }).first()).toBeVisible()
  }
  await page.getByRole('button', { name: '在 游戏 新增任务' }).click()
  const newDlg = page.getByRole('dialog', { name: '新任务' })
  await newDlg.getByLabel('任务名称').fill('打 rank')
  await newDlg.getByRole('button', { name: '保存' }).click()
  await expect(page.locator('.card', { hasText: '# 游戏' }).locator('.task-item', { hasText: '打 rank' })).toBeVisible()

  // 自定义重复：每 2 周的一、三
  await page.locator('.task-item', { hasText: '打 rank' }).locator('.task-main').click()
  const d2 = page.getByRole('dialog', { name: '编辑任务' })
  await d2.getByLabel('截止日期').fill('2030-01-01')
  await d2.getByLabel('重复').selectOption('custom')
  await d2.getByLabel('间隔').fill('2')
  await d2.getByLabel('单位').selectOption('week')
  await d2.getByRole('button', { name: '一' }).click()
  await d2.getByRole('button', { name: '三' }).click()
  await d2.getByRole('button', { name: '保存' }).click()
  await expect(page.locator('.task-item', { hasText: '打 rank' })).toContainText('每 2 周的 一、三')
  await page.screenshot({ path: 'test-results/todo-projects.png', fullPage: true })

  // 首页卡片
  await nav(page, '首页').click()
  await expect(page.getByText('今天的 Todo')).toBeVisible()
})
