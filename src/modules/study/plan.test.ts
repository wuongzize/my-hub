import { describe, expect, it } from 'vitest'
import {
  defaultLinuxLessons,
  doneThisWeek,
  expectedByToday,
  lessonsToText,
  parseLessons,
  planProgress,
  reminderMessage,
  toggleLesson,
  weekStart,
} from './plan'

// 2026-12-07 是周一
const WEEK = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13']

describe('weekStart', () => {
  it('周一到周日都算到同一个周一', () => {
    for (const d of WEEK) expect(weekStart(d)).toBe('2026-12-07')
    expect(weekStart('2026-12-14')).toBe('2026-12-14')
  })
})

describe('expectedByToday', () => {
  it('目标 4：一二=1、三四=2、五六=3、日=4', () => {
    expect(WEEK.map((d) => expectedByToday(d, 4))).toEqual([1, 1, 2, 2, 3, 3, 4])
  })
  it('其它目标按比例进位，不超过目标', () => {
    expect(WEEK.map((d) => expectedByToday(d, 2))).toEqual([1, 1, 1, 1, 2, 2, 2])
    expect(WEEK.map((d) => expectedByToday(d, 8))).toEqual([2, 2, 4, 4, 6, 6, 8])
    expect(expectedByToday('2026-12-13', 0)).toBe(0)
  })
})

describe('进度与提醒文字', () => {
  const lessons = defaultLinuxLessons()
  it('默认 12 课，L6 有标题', () => {
    expect(lessons).toHaveLength(12)
    expect(lessons[5]).toMatchObject({ code: 'L6', title: 'apt, nano, YAML/JSON', doneDate: null })
  })

  it('本周只算周一到周日完成的', () => {
    let ls = toggleLesson(lessons, 'L1', '2026-12-06', 1) // 上周日
    ls = toggleLesson(ls, 'L2', '2026-12-07', 2)
    ls = toggleLesson(ls, 'L3', '2026-12-09', 3)
    expect(doneThisWeek(ls, '2026-12-10')).toBe(2)
    expect(doneThisWeek(ls, '2026-12-14')).toBe(0)
  })

  it('落后 / 正常 / 达成', () => {
    const done = (n: number, date: string) => lessons.map((l, i) => (i < n ? { ...l, doneDate: date, doneAt: 1 } : l))
    // 周五要 3 课，只做了 1 课
    expect(reminderMessage({ name: 'Linux 计划', weeklyGoal: 4, lessons: done(5, '2026-12-01').map((l, i) => (i === 4 ? { ...l, doneDate: '2026-12-08' } : l)) }, '2026-12-11')).toEqual({
      title: 'Linux 计划 · 本周 1/4 课',
      body: '落后 2 课 ⚠️\n下一课：L6 – apt, nano, YAML/JSON',
    })
    // 周三做了 2 课
    expect(reminderMessage({ name: 'Linux 计划', weeklyGoal: 4, lessons: done(2, '2026-12-08') }, '2026-12-09').body).toBe('进度正常 ✅\n下一课：L3')
    // 达成
    expect(reminderMessage({ name: 'Linux 计划', weeklyGoal: 4, lessons: done(4, '2026-12-08') }, '2026-12-09').body).toContain('本周目标达成 🎉')
    // 全部完成
    expect(reminderMessage({ name: '', weeklyGoal: 4, lessons: done(12, '2026-12-01') }, '2026-12-09')).toEqual({
      title: '学习计划 · 本周 0/4 课',
      body: '全部课程已完成 🎉',
    })
  })

  it('planProgress 统计总数', () => {
    const p = planProgress({ weeklyGoal: 4, lessons: toggleLesson(lessons, 'L1', '2026-12-07', 1) }, '2026-12-07')
    expect(p).toMatchObject({ done: 1, expected: 1, behind: 0, totalDone: 1, total: 12 })
    expect(p.next?.code).toBe('L2')
  })

  it('再点一次取消完成', () => {
    const ls = toggleLesson(toggleLesson(lessons, 'L1', '2026-12-07', 1), 'L1', '2026-12-08', 2)
    expect(ls[0]).toMatchObject({ doneDate: null, doneAt: null })
  })
})

describe('parseLessons', () => {
  it('解析各种分隔符，没编号的自动编', () => {
    expect(parseLessons('L1 – 文件系统\nL2 - 权限\n3: 进程\nL4 用户\n\n网络').map((l) => [l.code, l.title])).toEqual([
      ['L1', '文件系统'],
      ['L2', '权限'],
      ['L3', '进程'],
      ['L4', '用户'],
      ['L5', '网络'],
    ])
  })
  it('同编号保留完成状态，重复编号加后缀', () => {
    const prev = toggleLesson(defaultLinuxLessons(), 'L6', '2026-12-07', 9)
    const out = parseLessons('L6 – 新标题\nl6 again', prev)
    expect(out[0]).toMatchObject({ code: 'L6', title: '新标题', doneDate: '2026-12-07', doneAt: 9 })
    expect(out[1]).toMatchObject({ code: 'L6-2', title: 'again', doneDate: null })
  })
  it('与 lessonsToText 来回一致', () => {
    const ls = defaultLinuxLessons()
    expect(parseLessons(lessonsToText(ls), ls)).toEqual(ls)
  })
})
