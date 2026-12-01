import { lazy } from 'react'
import type { HubModule } from '../../core/modules'
import { COLLECTIONS } from '../../schema'
import { StudyDashboardCard } from './DashboardCard'
import { StudyIcon } from './icons'

const study: HubModule = {
  id: 'study',
  title: '学习',
  icon: '🌱',
  NavIcon: StudyIcon,
  path: '/study',
  navOrder: 15,
  Page: lazy(() => import('./StudyPage')),
  dashboardCards: [{ id: 'github-streak', order: 15, Component: StudyDashboardCard }],
  collections: [COLLECTIONS.studySettings],
}

export default study
