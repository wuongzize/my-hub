import { useState } from 'react'
import { Modal } from '../../components/ui'
import { useUid } from '../../core/auth'
import { todayStr } from '../../core/dates'
import { shortId } from '../../core/id'
import type { NewDoc, Priority, Recurrence, Reminder, TodoProject, TodoTask } from '../../schema'
import { addTask, deleteTask, emptyTask, updateTask } from './actions'
import { PRIORITY_LABEL, RECURRENCE_PRESETS, reminderFireTime } from './logic'

type RecurChoice = 'none' | Recurrence['freq']

const REMINDER_OPTIONS = [
  { v: 0, label: '准时' },
  { v: 10, label: '10 分钟前' },
  { v: 30, label: '30 分钟前' },
  { v: 60, label: '1 小时前' },
  { v: 1440, label: '1 天前' },
]

function toLocalInput(ms: number) {
  const d = new Date(ms - new Date(ms).getTimezoneOffset() * 60000)
  return d.toISOString().slice(0, 16)
}

/** 新建 / 编辑任务。task 为 null 表示新建。 */
export function TaskEditor({
  task,
  defaults,
  projects,
  onClose,
}: {
  task: TodoTask | null
  defaults?: Partial<NewDoc<TodoTask>>
  projects: TodoProject[]
  onClose: () => void
}) {
  const uid = useUid()
  const [t, setT] = useState<NewDoc<TodoTask>>(() => {
    if (!task) return emptyTask(defaults)
    const { id: _i, schemaVersion: _s, createdAt: _c, updatedAt: _u, ...rest } = task
    return rest
  })
  const [newSub, setNewSub] = useState('')
  const set = <K extends keyof NewDoc<TodoTask>>(k: K, v: NewDoc<TodoTask>[K]) => setT((p) => ({ ...p, [k]: v }))
  const recurChoice: RecurChoice = t.recurrence?.freq ?? 'none'

  function setRecur(c: RecurChoice) {
    if (c === 'none') set('recurrence', null)
    else if (c === 'custom') set('recurrence', { freq: 'custom', interval: 2, unit: 'day' })
    else set('recurrence', RECURRENCE_PRESETS[c])
  }

  function save() {
    if (!t.title.trim()) return
    const data = { ...t, title: t.title.trim(), dueTime: t.dueDate ? t.dueTime : null }
    if (data.recurrence && !data.dueDate) data.dueDate = todayStr()
    if (task) updateTask(uid, task.id, data)
    else addTask(uid, data)
    onClose()
  }

  function addReminder(r: Reminder) {
    set('reminders', [...t.reminders, r])
  }

  return (
    <Modal title={task ? '编辑任务' : '新任务'} onClose={onClose}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <input className="input" aria-label="任务名称" placeholder="要做什么？" autoFocus={!task} value={t.title} onChange={(e) => set('title', e.target.value)} />
        <textarea className="input" aria-label="备注" placeholder="备注" rows={2} value={t.notes} onChange={(e) => set('notes', e.target.value)} />
        <div className="row gap">
          <label className="field grow">
            截止日期
            <input className="input" type="date" value={t.dueDate ?? ''} onChange={(e) => set('dueDate', e.target.value || null)} />
          </label>
          <label className="field grow">
            时间
            <input className="input" type="time" disabled={!t.dueDate} value={t.dueTime ?? ''} onChange={(e) => set('dueTime', e.target.value || null)} />
          </label>
        </div>
        <div className="row gap">
          <label className="field grow">
            项目
            <select className="input" value={t.projectId ?? ''} onChange={(e) => set('projectId', e.target.value || null)}>
              <option value="">收件箱</option>
              {projects
                .filter((p) => !p.archived || p.id === t.projectId)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
          </label>
          <label className="field grow">
            优先级
            <select className="input" value={t.priority} onChange={(e) => set('priority', Number(e.target.value) as Priority)}>
              {[1, 2, 3, 4].map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABEL[p]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="field">
          重复
          <select className="input" value={recurChoice} onChange={(e) => setRecur(e.target.value as RecurChoice)}>
            <option value="none">不重复</option>
            <option value="daily">每天</option>
            <option value="weekly">每周</option>
            <option value="monthly">每月</option>
            <option value="custom">自定义…</option>
          </select>
        </label>
        {t.recurrence?.freq === 'custom' && (
          <div className="form custom-recur">
            <div className="row gap">
              <span>每</span>
              <input
                className="input"
                style={{ width: 70 }}
                type="number"
                min={1}
                aria-label="间隔"
                value={t.recurrence.interval}
                onChange={(e) => set('recurrence', { ...t.recurrence!, interval: Math.max(1, Number(e.target.value) || 1) })}
              />
              <select className="input" style={{ width: 100 }} aria-label="单位" value={t.recurrence.unit} onChange={(e) => set('recurrence', { ...t.recurrence!, unit: e.target.value as Recurrence['unit'], byWeekday: undefined })}>
                <option value="day">天</option>
                <option value="week">周</option>
                <option value="month">个月</option>
              </select>
            </div>
            {t.recurrence.unit === 'week' && (
              <div className="chips" aria-label="星期">
                {'日一二三四五六'.split('').map((d, i) => {
                  const on = t.recurrence?.byWeekday?.includes(i)
                  return (
                    <button
                      type="button"
                      key={i}
                      className={on ? 'chip active' : 'chip'}
                      onClick={() => {
                        const cur = t.recurrence?.byWeekday ?? []
                        set('recurrence', { ...t.recurrence!, byWeekday: on ? cur.filter((x) => x !== i) : [...cur, i].sort() })
                      }}
                    >
                      {d}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        )}

        <div className="field">
          子任务
          <ul className="list">
            {t.subtasks.map((s) => (
              <li key={s.id} className="list-item">
                <input type="checkbox" className="check" checked={s.done} aria-label={`子任务 ${s.title}`} onChange={() => set('subtasks', t.subtasks.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)))} />
                <span className={s.done ? 'grow task-title done' : 'grow'} style={{ color: 'var(--text)' }}>
                  {s.title}
                </span>
                <button type="button" className="btn-icon" aria-label="删除子任务" onClick={() => set('subtasks', t.subtasks.filter((x) => x.id !== s.id))}>
                  ✕
                </button>
              </li>
            ))}
          </ul>
          <div className="row gap">
            <input
              className="input grow"
              placeholder="新增子任务"
              aria-label="新增子任务"
              value={newSub}
              onChange={(e) => setNewSub(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  if (newSub.trim()) set('subtasks', [...t.subtasks, { id: shortId(), title: newSub.trim(), done: false }])
                  setNewSub('')
                }
              }}
            />
            <button
              type="button"
              className="btn"
              onClick={() => {
                if (newSub.trim()) set('subtasks', [...t.subtasks, { id: shortId(), title: newSub.trim(), done: false }])
                setNewSub('')
              }}
            >
              加
            </button>
          </div>
        </div>

        <div className="field">
          提醒（推送通知之后推出，先记录时间）
          <ul className="list">
            {t.reminders.map((r) => {
              const fire = reminderFireTime(t, r)
              return (
                <li key={r.id} className="list-item small" style={{ color: 'var(--text)' }}>
                  <span className="grow">
                    🔔 {r.kind === 'relative' ? (REMINDER_OPTIONS.find((o) => o.v === r.minutesBefore)?.label ?? `${r.minutesBefore} 分钟前`) : '指定时间'}
                    {fire && <span className="muted"> · {new Date(fire).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>}
                  </span>
                  <button type="button" className="btn-icon" aria-label="删除提醒" onClick={() => set('reminders', t.reminders.filter((x) => x.id !== r.id))}>
                    ✕
                  </button>
                </li>
              )
            })}
          </ul>
          <div className="row gap">
            <select
              className="input grow"
              aria-label="新增提醒"
              value=""
              onChange={(e) => {
                const v = e.target.value
                if (v === 'abs') addReminder({ id: shortId(), kind: 'absolute', at: Date.now() + 3600_000, notifiedAt: null })
                else if (v !== '') addReminder({ id: shortId(), kind: 'relative', minutesBefore: Number(v), notifiedAt: null })
              }}
            >
              <option value="">+ 新增提醒…</option>
              {REMINDER_OPTIONS.map((o) => (
                <option key={o.v} value={o.v} disabled={!t.dueDate}>
                  截止{o.label}
                </option>
              ))}
              <option value="abs">指定时间</option>
            </select>
          </div>
          {t.reminders
            .filter((r) => r.kind === 'absolute')
            .map((r) => (
              <input
                key={r.id}
                type="datetime-local"
                className="input"
                aria-label="提醒时间"
                value={toLocalInput((r as { at: number }).at)}
                onChange={(e) => set('reminders', t.reminders.map((x) => (x.id === r.id ? { ...x, at: new Date(e.target.value).getTime() } : x)))}
              />
            ))}
        </div>

        <div className="row gap">
          {task && (
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                if (confirm('确定删除这个任务？')) {
                  deleteTask(uid, task.id)
                  onClose()
                }
              }}
            >
              删除
            </button>
          )}
          <button type="submit" className="btn btn-primary grow" disabled={!t.title.trim()}>
            保存
          </button>
        </div>
      </form>
    </Modal>
  )
}
