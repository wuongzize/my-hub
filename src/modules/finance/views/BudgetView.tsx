import { useEffect, useRef, useState } from 'react'
import { Card, ProgressBar } from '../../../components/ui'
import { useUid } from '../../../core/auth'
import { currentMonth } from '../../../core/dates'
import { centsToInput, formatRM, parseAmount } from '../../../core/money'
import { toast } from '../../../core/toast'
import { saveBudget } from '../actions'
import { useBudget, useCategories, useTransactionsInMonths } from '../hooks'
import { budgetStatus, summarizeMonth } from '../logic'
import { CategoryIcon } from '../categoryIcons'

export function BudgetView() {
  const uid = useUid()
  const month = currentMonth()
  const { data: budget, loading } = useBudget()
  const { data: categories } = useCategories()
  const { data: txs } = useTransactionsInMonths(month, month)
  const [monthly, setMonthly] = useState('')
  const [byCat, setByCat] = useState<Record<string, string>>({})
  const [warnPct, setWarnPct] = useState('80')

  // 载入完成后只初始化表单一次，之后的实时更新不覆盖正在编辑的内容
  const initialized = useRef(false)
  useEffect(() => {
    if (loading || initialized.current) return
    initialized.current = true
    setMonthly(budget?.monthlyCents ? centsToInput(budget.monthlyCents) : '')
    setByCat(Object.fromEntries(Object.entries(budget?.byCategory ?? {}).map(([k, v]) => [k, centsToInput(v)])))
    setWarnPct(String(Math.round((budget?.warnRatio ?? 0.8) * 100)))
  }, [loading, budget])

  const lines = budgetStatus(budget, summarizeMonth(txs, month), categories)
  const expenseCats = categories.filter((c) => c.type === 'expense' && !c.archived)

  function save() {
    const byCategory: Record<string, number> = {}
    for (const [k, v] of Object.entries(byCat)) {
      const c = parseAmount(v)
      if (c) byCategory[k] = c
    }
    const warn = Math.min(100, Math.max(10, Number(warnPct) || 80)) / 100
    saveBudget(uid, budget, { monthlyCents: parseAmount(monthly), byCategory, warnRatio: warn }).catch((e) =>
      toast('保存失败：' + e.message, 'error'),
    )
    toast('预算已保存', 'success')
  }

  return (
    <>
      {lines.length > 0 && (
        <Card title="本月使用情况">
          {lines.map((l) => (
            <div key={l.key}>
              <div className="row between small">
                <span>{l.label}</span>
                <span className={l.level === 'over' ? 'expense' : ''}>
                  {formatRM(l.spent)} / {formatRM(l.limit)}
                </span>
              </div>
              <ProgressBar ratio={l.ratio} warnRatio={budget?.warnRatio} />
            </div>
          ))}
        </Card>
      )}
      <Card title="每月预算">
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
        >
          <fieldset disabled={loading} className="form" style={{ border: 0, padding: 0, margin: 0 }}>
          <label className="field">
            每月总支出预算 (RM)
            <input className="input" inputMode="decimal" placeholder="不设" value={monthly} onChange={(e) => setMonthly(e.target.value)} />
          </label>
          <label className="field">
            用到多少 % 时提醒
            <input className="input" inputMode="numeric" value={warnPct} onChange={(e) => setWarnPct(e.target.value)} />
          </label>
          <h3 className="list-group-title">各类别预算 (RM)</h3>
          {expenseCats.map((c) => (
            <label key={c.id} className="row gap">
              <span className="grow row gap" style={{ alignItems: 'center' }}>
                <CategoryIcon icon={c.icon} size={18} color={c.color} /> {c.name}
              </span>
              <input
                className="input"
                style={{ width: 140 }}
                inputMode="decimal"
                placeholder="不设"
                aria-label={`${c.name} 预算`}
                value={byCat[c.id] ?? ''}
                onChange={(e) => setByCat({ ...byCat, [c.id]: e.target.value })}
              />
            </label>
          ))}
          <button className="btn btn-primary" type="submit">
            保存预算
          </button>
          </fieldset>
        </form>
      </Card>
    </>
  )
}
