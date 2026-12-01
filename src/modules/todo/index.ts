import { lazy } from 'react'
import type { HubModule } from '../../core/modules'
import { COLLECTIONS } from '../../schema'
import { TodoDashboardCard } from './DashboardCard'

const todo: HubModule = {
  id: 'todo',
  title: 'Todo',
  icon: '✅',
  path: '/todo',
  navOrder: 10,
  Page: lazy(() => import('./TodoPage')),
  dashboardCards: [{ id: 'today', order: 10, Component: TodoDashboardCard }],
  collections: [COLLECTIONS.todoTasks, COLLECTIONS.todoProjects],
}

export default todo
