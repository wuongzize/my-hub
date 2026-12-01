import { lazy } from 'react'
import type { HubModule } from '../../core/modules'
import { COLLECTIONS } from '../../schema'
import { WalletIcon } from '../../components/icons'
import { FinanceDashboardCard } from './DashboardCard'

const finance: HubModule = {
  id: 'finance',
  title: '记账',
  icon: '💰',
  NavIcon: WalletIcon,
  path: '/finance',
  navOrder: 20,
  Page: lazy(() => import('./FinancePage')),
  dashboardCards: [{ id: 'month', order: 20, Component: FinanceDashboardCard }],
  collections: [COLLECTIONS.financeTransactions, COLLECTIONS.financeCategories, COLLECTIONS.financeBudgets],
}

export default finance
