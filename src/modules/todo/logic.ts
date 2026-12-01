/** Todo 模块的纯函数（无 Firebase 依赖，方便测试） */
import { addDays, addMonthsClamped, parseDate, todayStr, toDateStr } from '../../core/dates'
import type { NewDoc, Recurrence, Reminder, TodoTask } from '../../schema'

export const PRIORITY_LABEL: Record<number, string> = { 1: 'P1 紧急', 2: 'P2 高', 3: 'P3 中', 4: '无' }
export const PRIORITY_COLOR: Record<number, string> = { 1: '#dc2626', 2: '#f97316', 3: '#3b82f6', 4: 'transparent' }

export const RECURRENCE_PRESETS: Record<Exclude<Recurrence['freq'], 'custom'>, Recurrence> = {
  daily: { freq: 'daily', interval: 1, unit: 'day' },
  weekly: { freq: 'weekly', interval: 1, unit: 'week' },
  monthly: { freq: 'monthly', interval: 1, unit: 'month' },
}

/** 按规则算出下一次日期（只走一步） */
export function stepDate(date: string, r: Recurrence): string {
  const n = Math.max(1, Math.floor(r.interval || 1))
  if (r.unit === 'day') return addDays(date, n)
  if (r.unit === 'month') return addMonthsClamped(date, n)
  // week
  const days = (r.byWeekday ?? []).filter((d) => d >= 0 && d <= 6).sort()
  if (!days.length) return addDays(date, 7 * n)
  const dow = parseDate(date).getDay()
  const laterThisWeek = days.find((d) => d > dow)
  if (laterThisWeek !== undefined) return addDays(date, laterThisWeek - dow)
  // 跳到 n 周后的那一周（周日开始），取第一个选中的星期
  const weekStart = addDays(date, -dow)
  return addDays(weekStart, 7 * n + days[0])
}

/**
 * 重复任务完成后，下一次的截止日期：从原截止日期按规则往后推，
 * 一直推到「今天或以后」，避免逾期很久的任务一次堆出好几个。
 */
export function nextDueDate(dueDate: string | null, r: Recurrence, today = todayStr()): string {
  let d = stepDate(dueDate ?? today, r)
  let guard = 0
  while (d < today && guard++ < 1000) d = stepDate(d, r)
  return d
}

/** 完成任务：返回当前任务的 patch，和（若是重复任务）下一次任务的数据 */
export function completeTask(task: TodoTask, now = Date.now()) {
  const patch = { completed: true, completedAt: now }
  if (!task.recurrence) return { patch, next: null }
  const next: NewDoc<TodoTask> = {
    title: task.title,
    notes: task.notes,
    projectId: task.projectId,
    priority: task.priority,
    dueDate: nextDueDate(task.dueDate, task.recurrence, todayStr(new Date(now))),
    dueTime: task.dueTime,
    subtasks: task.subtasks.map((s) => ({ ...s, done: false })),
    recurrence: task.recurrence,
    seriesId: task.seriesId ?? task.id,
    reminders: task.reminders.map((r) => ({ ...r, notifiedAt: null })),
    completed: false,
    completedAt: null,
  }
  return { patch, next }
}

/** 排序：有日期的在前（早→晚），同日按时间、再按优先级 */
export function sortTasks(tasks: TodoTask[]): TodoTask[] {
  return [...tasks].sort(
    (a, b) =>
      (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') ||
      (a.dueTime ?? '99:99').localeCompare(b.dueTime ?? '99:99') ||
      a.priority - b.priority ||
      a.createdAt - b.createdAt,
  )
}

/** 「今天」视图：今天到期 + 已逾期 */
export function todayTasks(tasks: TodoTask[], today = todayStr()) {
  return sortTasks(tasks.filter((t) => !t.completed && t.dueDate !== null && t.dueDate <= today))
}

/** 「即将到期」视图：今天之后的，按日期分组 */
export function upcomingGroups(tasks: TodoTask[], today = todayStr()) {
  const groups = new Map<string, TodoTask[]>()
  for (const t of sortTasks(tasks.filter((t) => !t.completed && t.dueDate !== null && t.dueDate > today))) {
    const list = groups.get(t.dueDate!) ?? []
    list.push(t)
    groups.set(t.dueDate!, list)
  }
  return Array.from(groups, ([date, items]) => ({ date, items }))
}

export function noDateTasks(tasks: TodoTask[]) {
  return sortTasks(tasks.filter((t) => !t.completed && t.dueDate === null))
}

export function isOverdue(t: TodoTask, now = new Date()): boolean {
  if (t.completed || !t.dueDate) return false
  const today = toDateStr(now)
  if (t.dueDate < today) return true
  if (t.dueDate > today || !t.dueTime) return false
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  return t.dueTime < hhmm
}

export function recurrenceLabel(r: Recurrence | null): string {
  if (!r) return ''
  if (r.freq === 'daily') return '每天'
  if (r.freq === 'weekly') return '每周'
  if (r.freq === 'monthly') return '每月'
  const unit = { day: '天', week: '周', month: '个月' }[r.unit]
  const every = r.interval === 1 ? `每${unit === '个月' ? '月' : unit}` : `每 ${r.interval} ${unit}`
  if (r.unit === 'week' && r.byWeekday?.length) {
    return `${every}的 ${r.byWeekday.map((d) => '日一二三四五六'[d]).join('、')}`
  }
  return every
}

/**
 * 提醒的实际触发时间（epoch ms）。推送功能之后再做，这里先提供计算逻辑。
 * relative 提醒在无 dueTime 时按当天 09:00 计算。
 */
export function reminderFireTime(task: Pick<TodoTask, 'dueDate' | 'dueTime'>, r: Reminder): number | null {
  if (r.kind === 'absolute') return r.at
  if (!task.dueDate) return null
  const d = parseDate(task.dueDate)
  const [h, m] = (task.dueTime ?? '09:00').split(':').map(Number)
  d.setHours(h, m, 0, 0)
  return d.getTime() - r.minutesBefore * 60_000
}

export function subtaskProgress(t: TodoTask) {
  return { done: t.subtasks.filter((s) => s.done).length, total: t.subtasks.length }
}
