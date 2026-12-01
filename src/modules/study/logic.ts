/** 学习模块的纯函数：解析 GitHub 数据、算连续天数、热力图、每周统计。 */
import { addDays, parseDate, toDateStr } from '../../core/dates'

/** 每天的提交（贡献）次数：key = 'YYYY-MM-DD' */
export type Calendar = Record<string, number>

export interface CommitItem {
  /** 'owner/repo' */
  repo: string
  /** 提交信息第一行 */
  message: string
  /** epoch ms */
  at: number
  url: string
}

export interface Activity {
  login: string
  calendar: Calendar
  /** 'contrib' = GitHub 贡献图（含已公开的私有贡献数）；'commits' = 只用公开仓库的提交搜索算 */
  source: 'contrib' | 'commits'
  commits: CommitItem[]
  fetchedAt: number
}

export const DEFAULT_GITHUB_LOGIN = 'wuongzize'
export const DEFAULT_WEEKLY_GOAL = 5
/** 缓存多久后重新抓（GitHub 未登录 API 有频率限制，搜索每分钟 10 次） */
export const REFRESH_MS = 30 * 60 * 1000

/** 贡献图：第三方开源服务（抓 GitHub 个人主页的绿格子，支持 CORS） */
export const contribUrl = (login: string) => `https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(login)}?y=last`
/** 最近提交：GitHub 官方提交搜索（只有公开仓库、默认分支） */
export const commitsUrl = (login: string) =>
  `https://api.github.com/search/commits?q=${encodeURIComponent('author:' + login)}&sort=author-date&order=desc&per_page=100`

/** GitHub 用户名规则：字母数字与单个 -，最长 39 */
export function isValidLogin(s: string): boolean {
  return /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(s)
}

export function parseContributions(json: unknown): Calendar | null {
  const list = (json as { contributions?: unknown })?.contributions
  if (!Array.isArray(list)) return null
  const cal: Calendar = {}
  for (const c of list) {
    const { date, count } = (c ?? {}) as { date?: unknown; count?: unknown }
    if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) && typeof count === 'number' && count > 0) cal[date] = count
  }
  return cal
}

export function parseCommitSearch(json: unknown): CommitItem[] | null {
  const items = (json as { items?: unknown })?.items
  if (!Array.isArray(items)) return null
  const out: CommitItem[] = []
  for (const it of items) {
    const i = it as { html_url?: string; repository?: { full_name?: string }; commit?: { message?: string; author?: { date?: string } } }
    const at = Date.parse(i?.commit?.author?.date ?? '')
    if (!Number.isFinite(at)) continue
    out.push({
      repo: i.repository?.full_name ?? '',
      message: (i.commit?.message ?? '').split('\n')[0].trim(),
      at,
      url: i.html_url ?? '',
    })
  }
  return out.sort((a, b) => b.at - a.at)
}

/** 贡献图抓不到时，用提交搜索结果按本地日期统计 */
export function calendarFromCommits(commits: CommitItem[]): Calendar {
  const cal: Calendar = {}
  for (const c of commits) {
    const d = toDateStr(new Date(c.at))
    cal[d] = (cal[d] ?? 0) + 1
  }
  return cal
}

const count = (cal: Calendar, d: string) => cal[d] ?? 0

/** 目前连续几天有提交。今天还没提交不算断（从昨天往回数）。 */
export function currentStreak(cal: Calendar, today: string): number {
  let d = count(cal, today) > 0 ? today : addDays(today, -1)
  let n = 0
  while (count(cal, d) > 0) {
    n++
    d = addDays(d, -1)
  }
  return n
}

export function longestStreak(cal: Calendar): number {
  const dates = Object.keys(cal).filter((d) => cal[d] > 0).sort()
  let best = 0
  let run = 0
  let prev = ''
  for (const d of dates) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1
    best = Math.max(best, run)
    prev = d
  }
  return best
}

/** 该日期所在周的星期一 */
export function weekStart(date: string): string {
  const dow = parseDate(date).getDay() // 0 = 周日
  return addDays(date, -((dow + 6) % 7))
}

export interface WeekStats {
  /** 周一到周日 */
  days: { date: string; count: number }[]
  total: number
  activeDays: number
}

export function weekStats(cal: Calendar, today: string): WeekStats {
  const start = weekStart(today)
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(start, i)
    return { date, count: count(cal, date) }
  })
  return {
    days,
    total: days.reduce((s, d) => s + d.count, 0),
    activeDays: days.filter((d) => d.count > 0).length,
  }
}

/** 最近 n 周（含本周）每周的提交数，旧 → 新 */
export function weeklyTotals(cal: Calendar, today: string, n = 12): { week: string; count: number }[] {
  const thisWeek = weekStart(today)
  return Array.from({ length: n }, (_, i) => {
    const week = addDays(thisWeek, -7 * (n - 1 - i))
    let c = 0
    for (let k = 0; k < 7; k++) c += count(cal, addDays(week, k))
    return { week, count: c }
  })
}

/** 最近 days 天（含今天）的总数 */
export function totalSince(cal: Calendar, today: string, days: number): number {
  const from = addDays(today, -(days - 1))
  return Object.entries(cal).reduce((s, [d, c]) => (d >= from && d <= today ? s + c : s), 0)
}

/**
 * 颜色深浅 0..4。以「有提交日子」的第 90 百分位当最深，避免一天特别多把其它天都压得很浅。
 */
export function levelScale(cal: Calendar): (c: number) => number {
  const vals = Object.values(cal).filter((v) => v > 0).sort((a, b) => a - b)
  const top = vals.length ? vals[Math.min(vals.length - 1, Math.floor(vals.length * 0.9))] : 1
  return (c) => (c <= 0 ? 0 : Math.max(1, Math.min(4, Math.ceil((c / Math.max(top, 1)) * 4))))
}

export interface HeatCell {
  date: string
  count: number
  level: number
  /** 今天之后的格子（本周还没到的日子）不画 */
  future: boolean
}

/** 热力图：weeks 列（旧 → 新），每列周一到周日；另给每个月 1 号所在的列号（画月份标签） */
export function heatmap(cal: Calendar, today: string, weeks = 53): { columns: HeatCell[][]; months: { col: number; label: string }[] } {
  const level = levelScale(cal)
  const first = addDays(weekStart(today), -7 * (weeks - 1))
  const columns: HeatCell[][] = []
  const months: { col: number; label: string }[] = []
  for (let w = 0; w < weeks; w++) {
    const col: HeatCell[] = []
    for (let d = 0; d < 7; d++) {
      const date = addDays(first, w * 7 + d)
      const c = count(cal, date)
      col.push({ date, count: c, level: level(c), future: date > today })
    }
    // 这一列包含某月 1 号 → 在这一列标上那个月
    const firstOfMonth = col.find((c) => c.date.endsWith('-01'))
    if (firstOfMonth) months.push({ col: w, label: `${Number(firstOfMonth.date.slice(5, 7))}月` })
    columns.push(col)
  }
  return { columns, months }
}

/** 今天的鼓励语 */
export function todayMessage(todayCount: number, streak: number): string {
  if (todayCount > 0) return streak > 1 ? `今天提交了 ${todayCount} 次，已经连续 ${streak} 天` : `今天提交了 ${todayCount} 次，继续保持`
  if (streak > 0) return `已经连续 ${streak} 天，今天学完记得 push，别断掉`
  return '今天还没有提交，学完记得 push 上 GitHub'
}

export function ago(at: number, now = Date.now()): string {
  const m = Math.floor((now - at) / 60000)
  if (m < 1) return '刚刚'
  if (m < 60) return `${m} 分钟前`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} 小时前`
  const d = Math.floor(h / 24)
  if (d < 60) return `${d} 天前`
  return `${Math.floor(d / 30)} 个月前`
}

export function isStale(fetchedAt: number | null | undefined, now = Date.now()): boolean {
  return !fetchedAt || now - fetchedAt > REFRESH_MS
}
