import { useState } from 'react'
import { NavLink, Route, Routes } from 'react-router-dom'
import { Card, PageHeader } from '../../components/ui'
import { useUid } from '../../core/auth'
import { addDays, friendlyDate, todayStr } from '../../core/dates'
import type { NewDoc, TodoProject, TodoTask } from '../../schema'
import { addProject, addTask, emptyTask, updateProject } from './actions'
import { PROJECT_COLORS } from './defaults'
import { useCompletedTasks, useOpenTasks, useProjects } from './hooks'
import { noDateTasks, sortTasks, todayTasks, upcomingGroups } from './logic'
import { TaskEditor } from './TaskEditor'
import { TaskItem } from './TaskItem'

const tabs = [
  { to: '/todo', label: '今天', end: true },
  { to: '/todo/upcoming', label: '即将到期' },
  { to: '/todo/projects', label: '按项目' },
  { to: '/todo/done', label: '已完成' },
]

type Editing = { task: TodoTask | null; defaults?: Partial<NewDoc<TodoTask>> } | null

/** 顶部快速新增：输入标题按 Enter，默认截止今天（可在编辑里改） */
function QuickAdd({ defaults, onMore }: { defaults: Partial<NewDoc<TodoTask>>; onMore: () => void }) {
  const uid = useUid()
  const [title, setTitle] = useState('')
  return (
    <form
      className="quick-add"
      onSubmit={(e) => {
        e.preventDefault()
        if (!title.trim()) return
        addTask(uid, emptyTask({ ...defaults, title: title.trim() }))
        setTitle('')
      }}
    >
      <input className="input grow" placeholder="+ 新增任务，按 Enter" aria-label="新增任务" value={title} onChange={(e) => setTitle(e.target.value)} />
      <button type="button" className="btn" onClick={onMore} aria-label="详细新增">
        ⋯
      </button>
    </form>
  )
}

function TaskList({ tasks, projects, onOpen, showDate }: { tasks: TodoTask[]; projects: TodoProject[]; onOpen: (t: TodoTask) => void; showDate?: boolean }) {
  return (
    <ul className="list">
      {tasks.map((t) => (
        <TaskItem key={t.id} task={t} projects={projects} onOpen={onOpen} showDate={showDate} />
      ))}
    </ul>
  )
}

function TodayView({ open, projects, onOpen, onNew }: ViewProps) {
  const today = todayStr()
  const list = todayTasks(open, today)
  const overdue = list.filter((t) => t.dueDate! < today)
  const due = list.filter((t) => t.dueDate === today)
  return (
    <>
      <Card>
        <QuickAdd defaults={{ dueDate: today }} onMore={() => onNew({ dueDate: today })} />
      </Card>
      {overdue.length > 0 && (
        <Card title={<span className="expense">已逾期 {overdue.length}</span>}>
          <TaskList tasks={overdue} projects={projects} onOpen={onOpen} />
        </Card>
      )}
      <Card title={`今天 · ${friendlyDate(today)}`}>{due.length ? <TaskList tasks={due} projects={projects} onOpen={onOpen} showDate={false} /> : <p className="empty">今天没有任务 🎉</p>}</Card>
    </>
  )
}

function UpcomingView({ open, projects, onOpen, onNew }: ViewProps) {
  const groups = upcomingGroups(open)
  const tomorrow = addDays(todayStr(), 1)
  const nodate = noDateTasks(open)
  return (
    <>
      <Card>
        <QuickAdd defaults={{ dueDate: tomorrow }} onMore={() => onNew({ dueDate: tomorrow })} />
      </Card>
      <Card>
        {groups.length ? (
          groups.map((g) => (
            <div key={g.date}>
              <h3 className="list-group-title">{friendlyDate(g.date)}</h3>
              <TaskList tasks={g.items} projects={projects} onOpen={onOpen} showDate={false} />
            </div>
          ))
        ) : (
          <p className="empty">没有即将到期的任务</p>
        )}
      </Card>
      {nodate.length > 0 && (
        <Card title="无截止日期">
          <TaskList tasks={nodate} projects={projects} onOpen={onOpen} />
        </Card>
      )}
    </>
  )
}

function ProjectsView({ open, projects, onOpen, onNew }: ViewProps) {
  const uid = useUid()
  const [name, setName] = useState('')
  const [manage, setManage] = useState(false)
  const active = projects.filter((p) => !p.archived)
  const sections = [...active.map((p) => ({ id: p.id as string | null, name: p.name, color: p.color })), { id: null, name: '收件箱', color: 'var(--muted)' }]
  return (
    <>
      {sections.map((s) => {
        const tasks = sortTasks(open.filter((t) => t.projectId === s.id))
        return (
          <Card
            key={s.id ?? 'inbox'}
            title={
              <span>
                <span style={{ color: s.color }}>#</span> {s.name} <span className="muted small">{tasks.length}</span>
              </span>
            }
            action={
              <button className="btn btn-sm" onClick={() => onNew({ projectId: s.id })} aria-label={`在 ${s.name} 新增任务`}>
                + 任务
              </button>
            }
          >
            {tasks.length ? <TaskList tasks={tasks} projects={projects} onOpen={onOpen} /> : <p className="empty small">没有任务</p>}
          </Card>
        )
      })}
      <Card title="管理项目" action={<button className="btn btn-sm" onClick={() => setManage(!manage)}>{manage ? '收起' : '展开'}</button>}>
        {manage && (
          <>
            <form
              className="row gap"
              onSubmit={(e) => {
                e.preventDefault()
                if (!name.trim()) return
                addProject(uid, { name: name.trim(), color: PROJECT_COLORS[projects.length % PROJECT_COLORS.length], order: Math.max(-1, ...projects.map((p) => p.order)) + 1, archived: false })
                setName('')
              }}
            >
              <input className="input grow" placeholder="新项目名称" aria-label="新项目名称" value={name} onChange={(e) => setName(e.target.value)} />
              <button className="btn btn-primary">新增</button>
            </form>
            <ul className="list">
              {projects.map((p) => (
                <li key={p.id} className="list-item" style={{ opacity: p.archived ? 0.5 : 1 }}>
                  <input type="color" value={p.color} aria-label="颜色" onChange={(e) => updateProject(uid, p.id, { color: e.target.value })} style={{ width: 28, height: 28, border: 0, background: 'none' }} />
                  <input className="input grow" defaultValue={p.name} aria-label="项目名称" onBlur={(e) => e.target.value.trim() && e.target.value !== p.name && updateProject(uid, p.id, { name: e.target.value.trim() })} />
                  <button className="btn btn-sm" onClick={() => updateProject(uid, p.id, { archived: !p.archived })}>
                    {p.archived ? '恢复' : '归档'}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
    </>
  )
}

function DoneView({ projects, onOpen }: Omit<ViewProps, 'open' | 'onNew'>) {
  const { data, loading } = useCompletedTasks(100)
  const groups = new Map<string, TodoTask[]>()
  for (const t of data) {
    const d = new Date(t.completedAt!)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    groups.set(key, [...(groups.get(key) ?? []), t])
  }
  return (
    <Card title="最近完成">
      {loading ? (
        <p className="empty">载入中…</p>
      ) : data.length ? (
        Array.from(groups, ([date, items]) => (
          <div key={date}>
            <h3 className="list-group-title">{friendlyDate(date)}</h3>
            <TaskList tasks={items} projects={projects} onOpen={onOpen} />
          </div>
        ))
      ) : (
        <p className="empty">还没有完成的任务</p>
      )}
    </Card>
  )
}

interface ViewProps {
  open: TodoTask[]
  projects: TodoProject[]
  onOpen: (t: TodoTask) => void
  onNew: (defaults: Partial<NewDoc<TodoTask>>) => void
}

export default function TodoPage() {
  const { data: open } = useOpenTasks()
  const { data: projects } = useProjects()
  const [editing, setEditing] = useState<Editing>(null)
  const props: ViewProps = {
    open,
    projects,
    onOpen: (task) => setEditing({ task }),
    onNew: (defaults) => setEditing({ task: null, defaults }),
  }
  return (
    <div className="page">
      <PageHeader title="Todo" />
      <nav className="subnav" aria-label="Todo 视图">
        {tabs.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end}>
            {t.label}
          </NavLink>
        ))}
      </nav>
      <Routes>
        <Route index element={<TodayView {...props} />} />
        <Route path="upcoming" element={<UpcomingView {...props} />} />
        <Route path="projects" element={<ProjectsView {...props} />} />
        <Route path="done" element={<DoneView {...props} />} />
      </Routes>
      <button className="fab" aria-label="新任务" onClick={() => props.onNew({ dueDate: todayStr() })}>
        +
      </button>
      {editing && <TaskEditor key={editing.task?.id ?? 'new'} task={editing.task} defaults={editing.defaults} projects={projects} onClose={() => setEditing(null)} />}
    </div>
  )
}
