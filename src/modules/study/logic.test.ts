import { describe, expect, it } from 'vitest'
import {
  calendarFromCommits,
  currentStreak,
  heatmap,
  isStale,
  isValidLogin,
  levelScale,
  longestStreak,
  parseCommitSearch,
  parseContributions,
  todayMessage,
  totalSince,
  weekStart,
  weekStats,
  weeklyTotals,
} from './logic'

describe('解析 GitHub 数据', () => {
  it('贡献图：只留 count > 0 的日子，格式不对返回 null', () => {
    const json = { total: { lastYear: 3 }, contributions: [{ date: '2026-11-30', count: 0, level: 0 }, { date: '2026-12-01', count: 3, level: 4 }, { date: 'bad', count: 1 }] }
    expect(parseContributions(json)).toEqual({ '2026-12-01': 3 })
    expect(parseContributions({ error: 'x' })).toBeNull()
    expect(parseContributions(null)).toBeNull()
  })

  it('提交搜索：取第一行信息、按时间新到旧；按本地（UTC+8）日期统计', () => {
    const json = {
      items: [
        { html_url: 'u1', repository: { full_name: 'me/a' }, commit: { message: 'first\n\nbody', author: { date: '2026-11-30T23:30:00.000+08:00' } } },
        { html_url: 'u2', repository: { full_name: 'me/b' }, commit: { message: 'second', author: { date: '2026-12-01T00:30:00Z' } } },
        { commit: { message: 'no date' } },
      ],
    }
    const commits = parseCommitSearch(json)!
    expect(commits.map((c) => c.message)).toEqual(['second', 'first'])
    expect(commits[0].repo).toBe('me/b')
    // 00:30Z = 新加坡 08:30，同一天
    expect(calendarFromCommits(commits)).toEqual({ '2026-11-30': 1, '2026-12-01': 1 })
    expect(parseCommitSearch({ message: 'API rate limit exceeded' })).toBeNull()
  })

  it('用户名格式', () => {
    expect(isValidLogin('wuongzize')).toBe(true)
    expect(isValidLogin('a-b-1')).toBe(true)
    expect(isValidLogin('-ab')).toBe(false)
    expect(isValidLogin('a--b')).toBe(false)
    expect(isValidLogin('')).toBe(false)
  })
})

describe('连续天数', () => {
  const cal = { '2026-11-25': 1, '2026-11-26': 2, '2026-11-27': 1, '2026-11-29': 4, '2026-11-30': 1 }
  it('今天还没提交：从昨天往回数，不算断', () => {
    expect(currentStreak(cal, '2026-12-01')).toBe(2)
  })
  it('今天有提交：包含今天', () => {
    expect(currentStreak({ ...cal, '2026-12-01': 1 }, '2026-12-01')).toBe(3)
  })
  it('昨天和今天都没有：0', () => {
    expect(currentStreak(cal, '2026-12-02')).toBe(0)
  })
  it('最长连续（跨月）', () => {
    expect(longestStreak(cal)).toBe(3)
    expect(longestStreak({})).toBe(0)
    expect(longestStreak({ '2026-01-31': 1, '2026-02-01': 1 })).toBe(2)
  })
})

describe('每周', () => {
  it('一周从星期一开始', () => {
    expect(weekStart('2026-12-01')).toBe('2026-11-30') // 周二 → 周一
    expect(weekStart('2026-11-30')).toBe('2026-11-30')
    expect(weekStart('2026-12-06')).toBe('2026-11-30') // 周日
  })
  it('本周统计', () => {
    const s = weekStats({ '2026-11-29': 9, '2026-11-30': 2, '2026-12-01': 3 }, '2026-12-01')
    expect(s.days).toHaveLength(7)
    expect(s.days[0]).toEqual({ date: '2026-11-30', count: 2 })
    expect(s.total).toBe(5)
    expect(s.activeDays).toBe(2)
  })
  it('最近几周的总数，旧到新', () => {
    const w = weeklyTotals({ '2026-11-29': 9, '2026-11-30': 2, '2026-12-01': 3 }, '2026-12-01', 3)
    expect(w).toEqual([
      { week: '2026-11-16', count: 0 },
      { week: '2026-11-23', count: 9 },
      { week: '2026-11-30', count: 5 },
    ])
  })
  it('最近 N 天总数', () => {
    expect(totalSince({ '2025-12-01': 5, '2025-12-02': 1, '2026-12-01': 3 }, '2026-12-01', 365)).toBe(4)
  })
})

describe('热力图', () => {
  it('53 列 × 7 天，最后一列是本周，今天之后标 future', () => {
    const { columns, months } = heatmap({ '2026-12-01': 2 }, '2026-12-01')
    expect(columns).toHaveLength(53)
    expect(columns.every((c) => c.length === 7)).toBe(true)
    const last = columns[52]
    expect(last[0].date).toBe('2026-11-30')
    expect(last[1]).toMatchObject({ date: '2026-12-01', count: 2, level: 4, future: false })
    expect(last[2].future).toBe(true)
    expect(months[months.length - 1]).toEqual({ col: 52, label: '12月' })
  })
  it('深浅：一天特别多不会把其它天压到最浅', () => {
    const cal: Record<string, number> = {}
    for (let i = 1; i <= 20; i++) cal[`2026-11-${String(i).padStart(2, '0')}`] = 4
    cal['2026-11-21'] = 100
    const level = levelScale(cal)
    expect(level(0)).toBe(0)
    expect(level(1)).toBe(1)
    expect(level(4)).toBe(4)
    expect(level(100)).toBe(4)
  })
})

it('鼓励语与缓存过期', () => {
  expect(todayMessage(3, 4)).toContain('连续 4 天')
  expect(todayMessage(0, 2)).toContain('别断掉')
  expect(todayMessage(0, 0)).toContain('还没有提交')
  expect(isStale(null)).toBe(true)
  expect(isStale(1000, 1000 + 60_000)).toBe(false)
  expect(isStale(1000, 1000 + 31 * 60_000)).toBe(true)
})
