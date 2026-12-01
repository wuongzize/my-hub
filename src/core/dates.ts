/** 日期工具：一律用设备本地时区（用户在 Asia/Singapore, UTC+8）。日期格式 'YYYY-MM-DD'，月份 'YYYY-MM'。 */

const pad = (n: number) => String(n).padStart(2, '0')

export function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function todayStr(now = new Date()): string {
  return toDateStr(now)
}

export function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function monthOf(date: string): string {
  return date.slice(0, 7)
}

export function currentMonth(now = new Date()): string {
  return monthOf(toDateStr(now))
}

export function addDays(date: string, n: number): string {
  const d = parseDate(date)
  d.setDate(d.getDate() + n)
  return toDateStr(d)
}

/** 加 n 个月；31 号遇到短月份时取当月最后一天 */
export function addMonthsClamped(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number)
  const target = new Date(y, m - 1 + n, 1)
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
  target.setDate(Math.min(d, lastDay))
  return toDateStr(target)
}

export function addMonthsToMonth(month: string, n: number): string {
  return addMonthsClamped(month + '-01', n).slice(0, 7)
}

export function monthRange(month: string): { start: string; end: string } {
  const start = month + '-01'
  const end = addDays(addMonthsClamped(start, 1), -1)
  return { start, end }
}

export function daysInMonth(month: string): number {
  return Number(monthRange(month).end.slice(8))
}

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']

export function weekdayName(date: string): string {
  return '周' + WEEKDAYS[parseDate(date).getDay()]
}

/** 友好显示：今天 / 明天 / 昨天 / 12月3日 周三 */
export function friendlyDate(date: string, today = todayStr()): string {
  if (date === today) return '今天'
  if (date === addDays(today, 1)) return '明天'
  if (date === addDays(today, -1)) return '昨天'
  const d = parseDate(date)
  const sameYear = date.slice(0, 4) === today.slice(0, 4)
  return `${sameYear ? '' : d.getFullYear() + '年'}${d.getMonth() + 1}月${d.getDate()}日 ${weekdayName(date)}`
}

export function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number)
  return `${y}年${m}月`
}
