import { NavLink, Route, Routes } from 'react-router-dom'
import { PageHeader } from '../../components/ui'
import { BudgetView } from './views/BudgetView'
import { CategoriesView } from './views/CategoriesView'
import { Overview } from './views/Overview'
import { RecordsView } from './views/RecordsView'
import { StatsView } from './views/StatsView'

const tabs = [
  { to: '/finance', label: '记一笔', end: true },
  { to: '/finance/records', label: '记录' },
  { to: '/finance/stats', label: '统计' },
  { to: '/finance/budget', label: '预算' },
  { to: '/finance/categories', label: '类别' },
]

export default function FinancePage() {
  return (
    <div className="page">
      <PageHeader title="记账" />
      <nav className="subnav" aria-label="记账">
        {tabs.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end}>
            {t.label}
          </NavLink>
        ))}
      </nav>
      <Routes>
        <Route index element={<Overview />} />
        <Route path="records" element={<RecordsView />} />
        <Route path="stats" element={<StatsView />} />
        <Route path="budget" element={<BudgetView />} />
        <Route path="categories" element={<CategoriesView />} />
      </Routes>
    </div>
  )
}
