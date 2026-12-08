import { Link } from 'react-router-dom'
import { Card, ProgressBar } from '../../components/ui'
import { todayStr } from '../../core/dates'
import { useStudyPlan } from './hooks'
import { StudyIcon } from './icons'
import { lessonLabel, planProgress, statusText } from './plan'

/** 首页卡片：本周完成几课、是否落后、下一课 */
export function StudyPlanDashboardCard() {
  const { plan, loading } = useStudyPlan()
  const p = plan ? planProgress(plan, todayStr()) : null
  return (
    <Card title={<><StudyIcon /> {plan?.name ?? '学习计划'}</>} action={<Link to="/study">详情 ›</Link>}>
      {!p ? (
        <p className="small muted" style={{ margin: 0 }}>{loading ? '读取中…' : '还没有课程计划'}</p>
      ) : (
        <>
          <div className="row" style={{ gap: 8, alignItems: 'baseline' }}>
            <span className="big-number" data-testid="dash-plan-week">
              {p.done}/{p.goal}
            </span>
            <span className="muted">本周课</span>
            <span className="grow" />
            <span className="small" style={{ fontWeight: 700 }}>
              {statusText(p)}
            </span>
          </div>
          <ProgressBar ratio={p.goal ? p.done / p.goal : 0} warnRatio={2} />
          <div className="small muted">{p.next ? `下一课：${lessonLabel(p.next)}` : '全部课程已完成 🎉'}</div>
        </>
      )}
    </Card>
  )
}
