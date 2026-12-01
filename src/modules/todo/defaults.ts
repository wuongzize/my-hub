import type { NewDoc, TodoProject } from '../../schema'

/** 默认项目分组，固定 id 避免多设备重复建立 */
export const DEFAULT_PROJECTS: (NewDoc<TodoProject> & { id: string })[] = [
  { id: 'proj-study', name: '学业', color: '#3b82f6', order: 0, archived: false },
  { id: 'proj-li', name: 'LI', color: '#10b981', order: 1, archived: false },
  { id: 'proj-games', name: '游戏', color: '#8b5cf6', order: 2, archived: false },
  { id: 'proj-plan', name: '学习计划', color: '#f59e0b', order: 3, archived: false },
]

export const PROJECT_COLORS = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#ef4444', '#ec4899', '#14b8a6', '#64748b']
