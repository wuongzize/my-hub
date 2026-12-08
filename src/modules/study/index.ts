import { lazy } from 'react'
import type { HubModule } from '../../core/modules'
import { COLLECTIONS } from '../../schema'
import { StudyDashboardCard } from './DashboardCard'
import { StudyIcon } from './icons'
import { StudyPlanDashboardCard } from './PlanCard'

const study: HubModule = {
  id: 'study',
  title: '学习',
  icon: '🌱',
  NavIcon: StudyIcon,
  path: '/study',
  navOrder: 15,
  Page: lazy(() => import('./StudyPage')),
  dashboardCards: [
    { id: 'plan-week', order: 14, Component: StudyPlanDashboardCard },
    { id: 'github-streak', order: 15, Component: StudyDashboardCard },
  ],
  // core_push_devices 不进备份（token 只对那台设备有效）
  collections: [COLLECTIONS.studyPlans, COLLECTIONS.studySettings],
}

export default study
