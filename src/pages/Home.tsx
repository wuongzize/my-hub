import { Link } from 'react-router-dom'
import { useAuth } from '../core/auth'
import { allDashboardCards, modules } from '../modules/registry'

/** 首页 dashboard：各模块通过 dashboardCards 自己提供卡片。 */
export function Home() {
  const { user } = useAuth()
  const hour = new Date().getHours()
  const greet = hour < 12 ? '早安' : hour < 18 ? '午安' : '晚安'
  const cards = allDashboardCards()
  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>
            {greet}
            {user?.displayName ? `，${user.displayName.split(' ')[0]}` : ''}
          </h1>
          <p className="muted">
            {new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' })}
          </p>
        </div>
      </header>
      <div className="dashboard">
        {cards.map(({ id, moduleId, Component }) => (
          <Component key={`${moduleId}:${id}`} />
        ))}
      </div>
      <div className="quick-links">
        {modules.map((m) => (
          <Link key={m.id} to={m.path} className="quick-link">
            <span aria-hidden>{m.icon}</span> {m.title}
          </Link>
        ))}
      </div>
    </div>
  )
}
