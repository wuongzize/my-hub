import { Link } from 'react-router-dom'
import { Card } from '../../components/ui'
import { todayStr } from '../../core/dates'
import { Cell } from './Heatmap'
import { useGithubActivity, useStudySettings } from './hooks'
import { FlameIcon, StudyIcon } from './icons'
import { currentStreak, levelScale, weekStats } from './logic'

const DOW = ['一', '二', '三', '四', '五', '六', '日']

export function StudyDashboardCard() {
  const { login, weeklyGoal } = useStudySettings()
  const { data, loading, error } = useGithubActivity(login)
  const today = todayStr()
  const cal = data?.calendar ?? {}
  const streak = currentStreak(cal, today)
  const week = weekStats(cal, today)
  const level = levelScale(cal)
  return (
    <Card title={<><StudyIcon /> GitHub 学习</>} action={<Link to="/study/github">详情 ›</Link>}>
      {!data ? (
        <p className="small muted" style={{ margin: 0 }}>
          {loading ? '正在读取 GitHub…' : error ? `读不到 GitHub：${error}` : '还没有数据'}
        </p>
      ) : (
        <>
          <div className="row" style={{ gap: 8 }}>
            <span style={{ color: streak ? 'var(--accent)' : 'var(--muted)' }}>
              <FlameIcon size={26} />
            </span>
            <span className="big-number" data-testid="dash-study-streak">
              {streak}
            </span>
            <span className="muted">天连续</span>
          </div>
          <div className="row" style={{ gap: 6 }} aria-label="本周每天">
            {week.days.map((d, i) => (
              <div key={d.date} className="center small muted" style={{ fontSize: '0.72rem' }}>
                <svg width={22} height={22} aria-hidden style={{ display: 'block' }}>
                  <Cell level={d.date > today ? 0 : level(d.count)} size={20} x={1} y={1} />
                  {d.date === today && <rect x={0} y={0} width={22} height={22} rx={6} fill="none" stroke="var(--accent)" strokeWidth={2} />}
                </svg>
                {DOW[i]}
              </div>
            ))}
          </div>
          <div className="small muted">
            今天 {cal[today] ?? 0} 次 · 本周 {week.activeDays}/{weeklyGoal} 天
          </div>
        </>
      )}
    </Card>
  )
}
