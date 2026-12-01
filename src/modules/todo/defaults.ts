import type { NewDoc, TodoProject } from '../../schema'

/** 默认项目分组，固定 id 避免多设备重复建立 */
export const DEFAULT_PROJECTS: (NewDoc<TodoProject> & { id: string })[] = [
  { id: 'proj-study', name: '学业', color: '#6f8aa6', order: 0, archived: false },
  { id: 'proj-li', name: 'LI', color: '#5a8545', order: 1, archived: false },
  { id: 'proj-games', name: '游戏', color: '#8a76a0', order: 2, archived: false },
  { id: 'proj-plan', name: '学习计划', color: '#d9a53f', order: 3, archived: false },
]

export const PROJECT_COLORS = ['#6f8aa6', '#5a8545', '#8a76a0', '#d9a53f', '#c2603c', '#b0697a', '#5f8a84', '#7b7d63']
