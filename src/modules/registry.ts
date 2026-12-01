import type { HubModule } from '../core/modules'
import finance from './finance'
import todo from './todo'

/**
 * 模块注册表 —— 新增模块只需要在这里加一行（见 docs/ADDING-A-MODULE.md）。
 * 为了减少多人在不同 branch 上的合并冲突：每个模块各占一行，按字母顺序排列。
 */
export const modules: HubModule[] = [
  finance,
  todo,
].sort((a, b) => a.navOrder - b.navOrder)

export function allDashboardCards() {
  return modules
    .flatMap((m) => (m.dashboardCards ?? []).map((c) => ({ ...c, moduleId: m.id })))
    .sort((a, b) => a.order - b.order)
}
