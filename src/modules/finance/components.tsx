import { addMonthsToMonth, friendlyDate, monthLabel } from '../../core/dates'
import { formatRM } from '../../core/money'
import type { FinanceCategory, FinanceTransaction } from '../../schema'
import { CategoryIcon } from './categoryIcons'

export function MonthPicker({ month, onChange }: { month: string; onChange: (m: string) => void }) {
  return (
    <div className="row gap" style={{ justifyContent: 'center' }}>
      <button className="btn-icon" aria-label="上个月" onClick={() => onChange(addMonthsToMonth(month, -1))}>
        ‹
      </button>
      <strong style={{ minWidth: 100, textAlign: 'center' }}>{monthLabel(month)}</strong>
      <button className="btn-icon" aria-label="下个月" onClick={() => onChange(addMonthsToMonth(month, 1))}>
        ›
      </button>
    </div>
  )
}

export function TxList({
  txs,
  categories,
  onSelect,
  groupByDate = true,
}: {
  txs: FinanceTransaction[]
  categories: FinanceCategory[]
  onSelect?: (t: FinanceTransaction) => void
  groupByDate?: boolean
}) {
  const cat = new Map(categories.map((c) => [c.id, c]))
  const groups: { date: string; items: FinanceTransaction[] }[] = []
  for (const t of txs) {
    const last = groups[groups.length - 1]
    if (groupByDate && last?.date === t.date) last.items.push(t)
    else groups.push({ date: t.date, items: [t] })
  }
  return (
    <div>
      {groups.map((g, i) => (
        <div key={g.date + i}>
          {groupByDate && <h3 className="list-group-title">{friendlyDate(g.date)}</h3>}
          <ul className="list">
            {g.items.map((t) => {
              const c = cat.get(t.categoryId)
              return (
                <li key={t.id} className="list-item" onClick={() => onSelect?.(t)} style={{ cursor: onSelect ? 'pointer' : undefined }}>
                  <span className="tx-icon" aria-hidden style={c ? { background: c.color + '26' } : undefined}>
                    <CategoryIcon icon={c?.icon} color={c?.color} />
                  </span>
                  <div className="tx-main">
                    <div>{c?.name ?? '未知类别'}</div>
                    {(t.note || !groupByDate) && (
                      <div className="small muted">
                        {!groupByDate && friendlyDate(t.date) + ' '}
                        {t.note}
                      </div>
                    )}
                  </div>
                  <span className={`tx-amount ${t.type}`}>
                    {formatRM(t.type === 'expense' ? -t.amountCents : t.amountCents, { sign: true })}
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}
