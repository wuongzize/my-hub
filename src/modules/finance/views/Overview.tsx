import { Link } from 'react-router-dom'
import { Card, Empty } from '../../../components/ui'
import { useUid } from '../../../core/auth'
import { addMonthsToMonth, currentMonth, monthOf } from '../../../core/dates'
import { formatRM } from '../../../core/money'
import { toast } from '../../../core/toast'
import type { FinanceTransaction } from '../../../schema'
import { addTransaction } from '../actions'
import { TxList } from '../components'
import { useBudget, useCategories, useLinkableAccounts, useTransactionsInMonths } from '../hooks'
import { budgetAlerts, budgetStatus, compare, sortTransactions, summarizeMonth } from '../logic'
import { TxForm, type TxDraft } from '../TxForm'

export function Overview() {
  const uid = useUid()
  const month = currentMonth()
  const prev = addMonthsToMonth(month, -1)
  const { data: categories } = useCategories()
  const { data: txs } = useTransactionsInMonths(prev, month)
  const { data: budget } = useBudget()
  const { linkable, all: accounts } = useLinkableAccounts()
  const summary = summarizeMonth(txs, month)
  const prevSummary = summarizeMonth(txs, prev)
  const cmp = compare(summary.expense, prevSummary.expense)
  const alerts = budgetAlerts(budgetStatus(budget, summary, categories))
  const recent = sortTransactions(txs.filter((t) => monthOf(t.date) === month)).slice(0, 8)

  function save(d: TxDraft) {
    addTransaction(uid, d, accounts)
    const cat = categories.find((c) => c.id === d.categoryId)
    // 保存后立即用「加上这一笔」的数据检查预算
    const fake = { ...d, id: 'pending', schemaVersion: 1, createdAt: 0, updatedAt: 0 } as FinanceTransaction
    const after = budgetAlerts(budgetStatus(budget, summarizeMonth([...txs, fake], month), categories))
    const newAlerts = after.filter((a) => !alerts.includes(a))
    const acc = d.accountId ? accounts.find((a) => a.id === d.accountId) : undefined
    toast(`已记录 ${cat?.name ?? ''} ${formatRM(d.amountCents)}${acc ? `（${acc.name}）` : ''}`, 'success', 2000)
    if (d.type === 'expense' && monthOf(d.date) === month && newAlerts.length) toast('⚠️ ' + newAlerts.join('；'), 'warn', 5000)
  }

  return (
    <>
      <Card>
        <TxForm quick categories={categories} accounts={linkable} onSubmit={save} />
      </Card>
      {alerts.length > 0 && (
        <div className="alert alert-danger" role="alert">
          ⚠️ {alerts.join('；')}
        </div>
      )}
      <Card title="本月" action={<Link to="/finance/stats">统计 ›</Link>}>
        <div className="stat-grid">
          <div className="stat">
            <div className="label">支出</div>
            <div className="value expense">{formatRM(summary.expense)}</div>
          </div>
          <div className="stat">
            <div className="label">收入</div>
            <div className="value income">{formatRM(summary.income)}</div>
          </div>
          <div className="stat">
            <div className="label">结余</div>
            <div className="value">{formatRM(summary.net)}</div>
          </div>
        </div>
        <p className="small muted" style={{ margin: 0 }}>
          支出比上个月 {cmp.diff >= 0 ? '多' : '少'} {formatRM(Math.abs(cmp.diff))}
          {cmp.pct !== null && `（${cmp.pct >= 0 ? '+' : ''}${Math.round(cmp.pct * 100)}%）`}
        </p>
      </Card>
      <Card title="最近记录" action={<Link to="/finance/records">全部 ›</Link>}>
        {recent.length ? <TxList txs={recent} categories={categories} accounts={accounts} /> : <Empty>这个月还没有记录，记第一笔吧</Empty>}
      </Card>
    </>
  )
}
