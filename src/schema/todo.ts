import type { BaseDoc } from './common'

/** Todo 模块（moduleId: todo）的数据结构 */

export const TODO_TASK_VERSION = 1
/** v2：默认项目颜色换成大地色（见 migrations.ts） */
export const TODO_PROJECT_VERSION = 2

/** 1 = 最高（P1），4 = 最低/无 */
export type Priority = 1 | 2 | 3 | 4

export interface Subtask {
  id: string
  title: string
  done: boolean
}

/**
 * 重复规则。完成一个重复任务时，会把它标记完成，并按规则新建下一次的任务
 * （新任务的 seriesId 与原任务相同）。
 * - daily / weekly / monthly：interval 固定为 1
 * - custom：每 interval 个 unit；unit = 'week' 时可选 byWeekday（0=周日 … 6=周六）
 */
export interface Recurrence {
  freq: 'daily' | 'weekly' | 'monthly' | 'custom'
  interval: number
  unit: 'day' | 'week' | 'month'
  byWeekday?: number[]
}

/**
 * 提醒（推送功能之后再做，这里只先定好结构）。
 * - relative：在截止时间前 minutesBefore 分钟提醒（需要 dueDate；无 dueTime 时按 09:00 算）
 * - absolute：在指定时刻 at（epoch ms）提醒
 * 推送服务发送后写入 notifiedAt，避免重复发送。
 */
export type Reminder =
  | { id: string; kind: 'relative'; minutesBefore: number; notifiedAt: number | null }
  | { id: string; kind: 'absolute'; at: number; notifiedAt: number | null }

/** users/{uid}/todo_tasks/{id} */
export interface TodoTask extends BaseDoc {
  title: string
  notes: string
  /** 所属项目 id，null = 收件箱 */
  projectId: string | null
  priority: Priority
  /** 本地日期 'YYYY-MM-DD'，null = 无截止日期 */
  dueDate: string | null
  /** 'HH:mm'，null = 全天 */
  dueTime: string | null
  subtasks: Subtask[]
  recurrence: Recurrence | null
  /** 同一系列重复任务共用的 id（第一次的任务 id） */
  seriesId: string | null
  reminders: Reminder[]
  completed: boolean
  /** 完成时间 epoch ms；未完成为 null */
  completedAt: number | null
}

/** users/{uid}/todo_projects/{id} */
export interface TodoProject extends BaseDoc {
  name: string
  color: string
  order: number
  archived: boolean
}
