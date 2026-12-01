import { lazy } from 'react'
import type { HubModule } from '../../core/modules'
import { COLLECTIONS } from '../../schema'
import { AssetsDashboardCard } from './DashboardCard'
import { AssetsIcon } from './icons'

const assets: HubModule = {
  id: 'assets',
  title: '资产',
  icon: '🪙',
  NavIcon: AssetsIcon,
  path: '/assets',
  navOrder: 30,
  Page: lazy(() => import('./AssetsPage')),
  dashboardCards: [{ id: 'net-worth', order: 30, Component: AssetsDashboardCard }],
  collections: [COLLECTIONS.assetsAccounts, COLLECTIONS.assetsSnapshots, COLLECTIONS.assetsSettings],
}

export default assets
