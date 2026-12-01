import { describe, expect, it } from 'vitest'
import type { Recurrence, TodoTask } from '../../schema'
import { completeTask, isOverdue, nextDueDate, recurrenceLabel, reminderFireTime, stepDate, todayTasks, upcomingGroups } from './logic'

const task = (p: Partial<TodoTask>): TodoTask => ({
  id: 'a',
  schemaVersion: 1,
  createdAt: 0,
  updatedAt: 0,
  title: 't',
  notes: '',
  projectId: null,
  priority: 4,
  dueDate: null,
  dueTime: null,
  subtasks: [],
  recurrence: null,
  seriesId: null,
  reminders: [],
  completed: false,
  completedAt: null,
  ...p,
})

const R = (r: Partial<Recurrence>): Recurrence => ({ freq: 'custom', interval: 1, unit: 'day', ...r })

describe('recurrence', () => {
  it('steps daily/weekly/monthly', () => {
    expect(stepDate('2026-12-01', R({ freq: 'daily' }))).toBe('2026-12-02')
    expect(stepDate('2026-12-01', R({ unit: 'week' }))).toBe('2026-12-08')
    expect(stepDate('2026-01-31', R({ unit: 'month' }))).toBe('2026-02-28')
  })
  it('custom every 3 days / every 2 months', () => {
    expect(stepDate('2026-12-30', R({ interval: 3 }))).toBe('2027-01-02')
    expect(stepDate('2026-12-15', R({ interval: 2, unit: 'month' }))).toBe('2027-02-15')
  })
  it('weekly on chosen weekdays', () => {
    // 2026-12-01 is a Tuesday (2)
    const monWedFri = R({ unit: 'week', byWeekday: [1, 3, 5] })
    expect(stepDate('2026-12-01', monWedFri)).toBe('2026-12-02') // Wed
    expect(stepDate('2026-12-04', monWedFri)).toBe('2026-12-07') // Fri → next Mon
    const everyOtherMon = R({ unit: 'week', interval: 2, byWeekday: [1] })
    expect(stepDate('2026-11-30', everyOtherMon)).toBe('2026-12-14')
  })
  it('skips forward to today or later for overdue tasks', () => {
    expect(nextDueDate('2026-11-20', R({ freq: 'daily' }), '2026-12-01')).toBe('2026-12-01')
    expect(nextDueDate('2026-11-28', R({ unit: 'week' }), '2026-12-01')).toBe('2026-12-05')
    expect(nextDueDate(null, R({ freq: 'daily' }), '2026-12-01')).toBe('2026-12-02')
  })
  it('labels', () => {
    expect(recurrenceLabel(R({ freq: 'daily' }))).toBe('每天')
    expect(recurrenceLabel(R({ interval: 3 }))).toBe('每 3 天')
    expect(recurrenceLabel(R({ unit: 'week', byWeekday: [1, 3] }))).toBe('每周的 一、三')
  })
})

describe('completeTask', () => {
  it('non-recurring: just completes', () => {
    const r = completeTask(task({}), 1000)
    expect(r.patch).toEqual({ completed: true, completedAt: 1000 })
    expect(r.next).toBeNull()
  })
  it('recurring: creates next instance with reset subtasks and reminders', () => {
    const now = new Date('2026-12-01T10:00:00+08:00').getTime()
    const t = task({
      id: 'orig',
      dueDate: '2026-12-01',
      dueTime: '08:00',
      recurrence: R({ freq: 'weekly', unit: 'week' }),
      subtasks: [{ id: 's', title: 'x', done: true }],
      reminders: [{ id: 'r', kind: 'relative', minutesBefore: 10, notifiedAt: 5 }],
    })
    const { next } = completeTask(t, now)
    expect(next).toMatchObject({ dueDate: '2026-12-08', dueTime: '08:00', seriesId: 'orig', completed: false, completedAt: null })
    expect(next!.subtasks[0].done).toBe(false)
    expect(next!.reminders[0].notifiedAt).toBeNull()
  })
})

describe('views', () => {
  const tasks = [
    task({ id: '1', dueDate: '2026-11-30' }),
    task({ id: '2', dueDate: '2026-12-01', priority: 1 }),
    task({ id: '3', dueDate: '2026-12-01', dueTime: '09:00' }),
    task({ id: '4', dueDate: '2026-12-03' }),
    task({ id: '5', dueDate: '2026-12-01', completed: true }),
    task({ id: '6' }),
  ]
  it('today = due today + overdue, sorted', () => {
    expect(todayTasks(tasks, '2026-12-01').map((t) => t.id)).toEqual(['1', '3', '2'])
  })
  it('upcoming groups by date', () => {
    expect(upcomingGroups(tasks, '2026-12-01')).toEqual([{ date: '2026-12-03', items: [tasks[3]] }])
  })
  it('overdue respects time', () => {
    const now = new Date('2026-12-01T10:00:00+08:00')
    expect(isOverdue(tasks[2], now)).toBe(true)
    expect(isOverdue(tasks[1], now)).toBe(false)
    expect(isOverdue(tasks[0], now)).toBe(true)
  })
  it('reminder fire time', () => {
    const t = task({ dueDate: '2026-12-01', dueTime: '10:00' })
    expect(reminderFireTime(t, { id: 'r', kind: 'relative', minutesBefore: 30, notifiedAt: null })).toBe(new Date('2026-12-01T09:30:00+08:00').getTime())
    expect(reminderFireTime(task({ dueDate: '2026-12-01' }), { id: 'r', kind: 'relative', minutesBefore: 0, notifiedAt: null })).toBe(new Date('2026-12-01T09:00:00+08:00').getTime())
    expect(reminderFireTime(task({}), { id: 'r', kind: 'relative', minutesBefore: 0, notifiedAt: null })).toBeNull()
  })
})
