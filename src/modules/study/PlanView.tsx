import { useState } from 'react'
import { Card, Empty, Modal, ProgressBar } from '../../components/ui'
import { useUid } from '../../core/auth'
import { friendlyDate, todayStr } from '../../core/dates'
import { disablePush, enablePush, pushSupport, usePushDevice } from '../../core/push'
import { toast } from '../../core/toast'
import type { StudyLesson, StudyPlan } from '../../schema'
import { updatePlan } from './actions'
import { useStudyPlan } from './hooks'
import { lessonLabel, lessonsToText, parseLessons, planProgress, reminderMessage, setLessonDate, statusText, toggleLesson } from './plan'

/** 学习 › 课程：每周目标、课程清单（点一下完成）、每天 18:30 提醒 */
export function PlanView() {
  const uid = useUid()
  const { plan, loading } = useStudyPlan()
  const [editing, setEditing] = useState(false)
  const [picked, setPicked] = useState<StudyLesson | null>(null)
  const today = todayStr()

  if (!plan) return <Card>{loading ? <p className="empty">读取中…</p> : <Empty>还没有课程计划</Empty>}</Card>

  const p = planProgress(plan, today)
  const save = (lessons: StudyLesson[]) => updatePlan(uid, plan.id, { lessons })

  return (
    <>
      <Card
        title={plan.name}
        action={
          <button className="btn btn-sm" onClick={() => setEditing(true)}>
            编辑课程
          </button>
        }
      >
        <div className="row" style={{ gap: 8, alignItems: 'baseline' }}>
          <span className="muted small">本周</span>
          <span className="big-number" data-testid="plan-week">
            {p.done}/{p.goal}
          </span>
          <span className="muted">课</span>
          <span className="grow" />
          <span style={{ fontWeight: 700 }} data-testid="plan-status">
            {statusText(p)}
          </span>
        </div>
        <ProgressBar ratio={p.goal ? p.done / p.goal : 0} warnRatio={2} />
        <div className="small muted">
          按进度今天应完成 {p.expected} 课 · 全部 {p.totalDone}/{p.total} 课
        </div>
        <div style={{ fontWeight: 700 }} data-testid="plan-next">
          {p.next ? `下一课：${lessonLabel(p.next)}` : '全部课程已完成 🎉'}
        </div>
      </Card>

      <Card title="课程">
        {plan.lessons.length ? (
          <ul className="list">
            {plan.lessons.map((l) => (
              <li key={l.code} className="list-item task-item">
                <input
                  type="checkbox"
                  className="check"
                  checked={!!l.doneDate}
                  aria-label={`完成 ${l.code}`}
                  onChange={() => {
                    save(toggleLesson(plan.lessons, l.code, today, Date.now()))
                    if (!l.doneDate) toast(`${l.code} 完成 ✓`, 'success')
                  }}
                />
                <button className="task-main" onClick={() => setPicked(l)}>
                  <span className={l.doneDate ? 'task-title done' : 'task-title'}>
                    <b>{l.code}</b> {l.title || <span className="muted">（还没写标题）</span>}
                  </span>
                  {l.doneDate && <span className="task-meta small muted">完成于 {friendlyDate(l.doneDate, today)}</span>}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>还没有课程，点「编辑课程」加上</Empty>
        )}
      </Card>

      <ReminderCard plan={plan} today={today} />

      {editing && <EditPlanModal plan={plan} onClose={() => setEditing(false)} onSave={(patch) => (updatePlan(uid, plan.id, patch), setEditing(false))} />}
      {picked && (
        <LessonModal
          lesson={plan.lessons.find((l) => l.code === picked.code) ?? picked}
          today={today}
          onClose={() => setPicked(null)}
          onSetDate={(date) => (save(setLessonDate(plan.lessons, picked.code, date, Date.now())), setPicked(null))}
          onUndo={() => (save(plan.lessons.map((l) => (l.code === picked.code ? { ...l, doneDate: null, doneAt: null } : l))), setPicked(null))}
        />
      )}
    </>
  )
}

function ReminderCard({ plan, today }: { plan: StudyPlan; today: string }) {
  const uid = useUid()
  const device = usePushDevice(uid)
  const [busy, setBusy] = useState(false)
  const on = !!device.data?.topics.includes('study-daily')
  const support = pushSupport()
  const msg = reminderMessage(plan, today)
  return (
    <Card title="每天 18:30 提醒">
      <label className="row between" style={{ fontWeight: 700 }}>
        这台设备接收推送
        <input
          type="checkbox"
          className="check"
          checked={on}
          disabled={busy || device.loading}
          aria-label="每天 18:30 推送"
          onChange={async () => {
            if (on) return disablePush(uid, 'study-daily', device.data)
            setBusy(true)
            if (await enablePush(uid, 'study-daily', device.data)) toast('已开启，每天 18:30 会收到提醒', 'success')
            setBusy(false)
          }}
        />
      </label>
      {support === 'ios-install' && <p className="small muted" style={{ margin: 0 }}>iPhone 要先在 Safari 按「分享 → 添加到主屏幕」，再从主屏幕打开 my-hub 才能开启。</p>}
      {support === 'denied' && <p className="small error" style={{ margin: 0 }}>通知权限被拒绝了，请到浏览器 / 系统设置里允许 my-hub 发通知。</p>}
      {on && device.data?.lastSentAt && <p className="small muted" style={{ margin: 0 }}>上次推送：{new Date(device.data.lastSentAt).toLocaleString('zh-CN', { hour12: false })}</p>}
      <div className="stat" data-testid="plan-preview">
        <div className="label">推送预览（按现在的进度）</div>
        <div style={{ fontWeight: 700 }}>{msg.title}</div>
        <div className="small" style={{ whiteSpace: 'pre-line' }}>
          {msg.body}
        </div>
      </div>
    </Card>
  )
}

function EditPlanModal({ plan, onClose, onSave }: { plan: StudyPlan; onClose: () => void; onSave: (patch: Pick<StudyPlan, 'name' | 'weeklyGoal' | 'lessons'>) => void }) {
  const [name, setName] = useState(plan.name)
  const [goal, setGoal] = useState(plan.weeklyGoal)
  const [text, setText] = useState(lessonsToText(plan.lessons))
  const lessons = parseLessons(text, plan.lessons)
  const lost = plan.lessons.filter((l) => l.doneDate && !lessons.some((n) => n.code === l.code))
  return (
    <Modal title="编辑课程" onClose={onClose}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault()
          onSave({ name: name.trim() || '学习计划', weeklyGoal: goal, lessons })
        }}
      >
        <label className="field">
          计划名称
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="field">
          每周目标（周一到周日）
          <div className="chips" role="radiogroup" aria-label="每周目标课数">
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <button type="button" key={n} role="radio" aria-checked={goal === n} className={goal === n ? 'chip active' : 'chip'} onClick={() => setGoal(n)}>
                {n} 课
              </button>
            ))}
          </div>
        </div>
        <label className="field">
          课程清单（一行一课，例如「L6 – apt, nano, YAML/JSON」）
          <textarea className="input" rows={12} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
        </label>
        <span className="small muted">
          共 {lessons.length} 课。编号不变的课会保留完成日期。
          {lost.length > 0 && <span className="error"> 删掉的 {lost.map((l) => l.code).join('、')} 已完成记录会一起删除。</span>}
        </span>
        <button className="btn btn-primary" type="submit">
          保存
        </button>
      </form>
    </Modal>
  )
}

function LessonModal({ lesson, today, onClose, onSetDate, onUndo }: { lesson: StudyLesson; today: string; onClose: () => void; onSetDate: (d: string) => void; onUndo: () => void }) {
  const [date, setDate] = useState(lesson.doneDate ?? today)
  return (
    <Modal title={lessonLabel(lesson)} onClose={onClose}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault()
          if (date) onSetDate(date)
        }}
      >
        <label className="field">
          完成日期
          <input className="input" type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} />
        </label>
        <button className="btn btn-primary" type="submit" disabled={!date}>
          {lesson.doneDate ? '改日期' : '标记完成'}
        </button>
        {lesson.doneDate && (
          <button type="button" className="btn btn-danger" onClick={onUndo}>
            取消完成
          </button>
        )}
      </form>
    </Modal>
  )
}
