import { Link } from 'react-router-dom'
import { Fox } from '../components/Fox'
import { useAuth } from '../core/auth'
import { allDashboardCards, modules } from '../modules/registry'

/** 小狐狸的问候语：按时段轮换 */
function foxSays(hour: number, day: number): string {
  const lines =
    hour < 6
      ? ['夜深了，早点休息哦', '还没睡吗？明天也要加油']
      : hour < 12
        ? ['早安！今天也一起加油吧', '先喝杯水再开始吧', '新的一天，慢慢来']
        : hour < 18
          ? ['午安～记得休息一下眼睛', '下午也要有精神！', '今天进度怎么样？']
          : ['辛苦了，今天做得很好', '晚上好，记一下今天的开销吧', '放松一下，明天继续']
  return lines[day % lines.length]
}

/** 首页 dashboard：各模块通过 dashboardCards 自己提供卡片。 */
export function Home() {
  const { user } = useAuth()
  const now = new Date()
  const hour = now.getHours()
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
          <p className="muted small" style={{ margin: '2px 0 0' }}>
            {now.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' })}
          </p>
        </div>
      </header>
      <div className="hello">
        <Fox pose="face" size={64} className="fox-avatar" />
        <div className="bubble">{foxSays(hour, now.getDate())}</div>
      </div>
      <div className="dashboard">
        {cards.map(({ id, moduleId, Component }) => (
          <Component key={`${moduleId}:${id}`} />
        ))}
      </div>
      <div className="quick-links">
        {modules.map((m) => (
          <Link key={m.id} to={m.path} className="quick-link">
            {m.NavIcon ? <m.NavIcon /> : <span aria-hidden>{m.icon}</span>} {m.title}
          </Link>
        ))}
      </div>
    </div>
  )
}
