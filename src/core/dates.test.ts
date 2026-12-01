import { describe, expect, it } from 'vitest'
import { addDays, addMonthsClamped, addMonthsToMonth, daysInMonth, friendlyDate, monthRange, todayStr } from './dates'

describe('dates', () => {
  it('uses local timezone (Asia/Singapore) for today', () => {
    // 2026-12-01 23:30 UTC = 2026-12-02 07:30 UTC+8
    expect(todayStr(new Date('2026-12-01T23:30:00Z'))).toBe('2026-12-02')
  })
  it('adds days across months/years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })
  it('clamps month-end', () => {
    expect(addMonthsClamped('2026-01-31', 1)).toBe('2026-02-28')
    expect(addMonthsClamped('2028-01-31', 1)).toBe('2028-02-29')
    expect(addMonthsClamped('2026-12-15', 1)).toBe('2027-01-15')
    expect(addMonthsToMonth('2026-01', -1)).toBe('2025-12')
  })
  it('month range', () => {
    expect(monthRange('2026-02')).toEqual({ start: '2026-02-01', end: '2026-02-28' })
    expect(daysInMonth('2026-12')).toBe(31)
  })
  it('friendly dates', () => {
    expect(friendlyDate('2026-12-01', '2026-12-01')).toBe('今天')
    expect(friendlyDate('2026-12-02', '2026-12-01')).toBe('明天')
    expect(friendlyDate('2026-11-30', '2026-12-01')).toBe('昨天')
    expect(friendlyDate('2026-12-09', '2026-12-01')).toBe('12月9日 周三')
  })
})
