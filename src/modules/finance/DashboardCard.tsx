import { Link } from 'react-router-dom'
import { WalletIcon } from '../../components/icons'
import { Card, ProgressBar } from '../../components/ui'
import { currentMonth } from '../../core/dates'
import { formatRM } from '../../core/money'
import { useBudget, useCategories, useTransactionsInMonths } from './hooks'
import { budgetAlerts, budgetStatus, summarizeMonth } from './logic'

export function FinanceDashboardCard() {
  const month = currentMonth()
  const { data: txs } = useTransactionsInMonths(month, month)
  const { data: categories } = useCategories()
  const { data: budget } = useBudget()
  const s = summarizeMonth(txs, month)
  const lines = budgetStatus(budget, s, categories)
  const total = lines.find((l) => l.key === 'total')
  const alerts = budgetAlerts(lines)
  const top = Object.entries(s.expenseByCategory).sort((a, b) => b[1] - a[1])[0]
  const topCat = top && categories.find((c) => c.id === top[0])
  return (
    <Card title={<><WalletIcon /> 本月支出</>} action={<Link to="/finance">记一笔 ›</Link>}>
      <div className="big-number expense" data-testid="month-expense">
        {formatRM(s.expense)}
      </div>
      {total && (
        <>
          <ProgressBar ratio={total.ratio} warnRatio={budget?.warnRatio} />
          <div className="small muted">
            预算 {formatRM(total.limit)} · 剩余 {formatRM(total.limit - total.spent)}
          </div>
        </>
      )}
      <div className="small muted">
        收入 {formatRM(s.income)}
        {topCat && ` · 最多：${topCat.icon} ${topCat.name} ${formatRM(top[1])}`}
      </div>
      {alerts.length > 0 && <div className="alert alert-danger small">⚠️ {alerts.join('；')}</div>}
    </Card>
  )
}
