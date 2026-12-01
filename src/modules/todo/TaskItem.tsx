import { useUid } from '../../core/auth'
import { friendlyDate } from '../../core/dates'
import { toast } from '../../core/toast'
import type { TodoProject, TodoTask } from '../../schema'
import { toggleTask } from './actions'
import { isOverdue, PRIORITY_COLOR, recurrenceLabel, subtaskProgress } from './logic'

export function TaskItem({
  task,
  projects,
  onOpen,
  showDate = true,
}: {
  task: TodoTask
  projects: TodoProject[]
  onOpen?: (t: TodoTask) => void
  showDate?: boolean
}) {
  const uid = useUid()
  const project = projects.find((p) => p.id === task.projectId)
  const sub = subtaskProgress(task)
  const overdue = isOverdue(task)
  return (
    <li className="list-item task-item">
      <input
        type="checkbox"
        className="check"
        style={{ accentColor: task.priority < 4 ? PRIORITY_COLOR[task.priority] : undefined }}
        checked={task.completed}
        aria-label={`完成 ${task.title}`}
        onChange={() => {
          const next = toggleTask(uid, task)
          if (next) toast(`🔁 下一次：${friendlyDate(next)}`, 'info')
        }}
      />
      <button className="task-main" onClick={() => onOpen?.(task)}>
        <span className={task.completed ? 'task-title done' : 'task-title'}>
          {task.priority < 4 && <span className="prio" style={{ color: PRIORITY_COLOR[task.priority] }}>!{'!'.repeat(3 - task.priority)} </span>}
          {task.title}
        </span>
        <span className="task-meta small">
          {showDate && task.dueDate && (
            <span className={overdue ? 'expense' : 'muted'}>
              📅 {friendlyDate(task.dueDate)}
              {task.dueTime && ` ${task.dueTime}`}
            </span>
          )}
          {!showDate && task.dueTime && <span className={overdue ? 'expense' : 'muted'}>⏰ {task.dueTime}</span>}
          {task.recurrence && <span className="muted">🔁 {recurrenceLabel(task.recurrence)}</span>}
          {sub.total > 0 && (
            <span className="muted">
              ☑ {sub.done}/{sub.total}
            </span>
          )}
          {task.reminders.length > 0 && <span className="muted">🔔</span>}
          {project && (
            <span className="project-tag" style={{ color: project.color }}>
              # {project.name}
            </span>
          )}
        </span>
      </button>
    </li>
  )
}
