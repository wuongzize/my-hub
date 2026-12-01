import { Link } from 'react-router-dom'
import { TodoIcon } from '../../components/icons'
import { Card, Empty } from '../../components/ui'
import { todayStr } from '../../core/dates'
import { useOpenTasks, useProjects } from './hooks'
import { todayTasks, upcomingGroups } from './logic'
import { TaskItem } from './TaskItem'

export function TodoDashboardCard() {
  const { data: open, loading } = useOpenTasks()
  const { data: projects } = useProjects()
  const today = todayStr()
  const list = todayTasks(open, today)
  const overdue = list.filter((t) => t.dueDate! < today).length
  const next = upcomingGroups(open, today)[0]
  return (
    <Card title={<><TodoIcon /> 今天的 Todo</>} action={<Link to="/todo">全部 ›</Link>}>
      {overdue > 0 && <div className="small expense">{overdue} 个已逾期</div>}
      {loading ? (
        <p className="empty">载入中…</p>
      ) : list.length ? (
        <ul className="list">
          {list.slice(0, 6).map((t) => (
            <TaskItem key={t.id} task={t} projects={projects} />
          ))}
        </ul>
      ) : (
        <Empty size={110}>今天没有任务，休息一下吧</Empty>
      )}
      {list.length > 6 && <Link to="/todo" className="small">还有 {list.length - 6} 个…</Link>}
      {next && <div className="small muted">接下来：{next.items[0].title}（{next.date.slice(5).replace('-', '/')}）</div>}
    </Card>
  )
}
