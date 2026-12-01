import { useRef, useState } from 'react'
import { todayStr } from '../../core/dates'
import { centsToInput, parseAmount } from '../../core/money'
import type { FinanceCategory, FinanceTransaction, TxType } from '../../schema'
import { CategoryIcon } from './categoryIcons'

export interface TxDraft {
  type: TxType
  amountCents: number
  categoryId: string
  date: string
  note: string
}

interface Props {
  categories: FinanceCategory[]
  initial?: FinanceTransaction
  /** 快速记账模式：自动聚焦金额、保存后清空 */
  quick?: boolean
  onSubmit: (draft: TxDraft) => void
  onDelete?: () => void
}

/**
 * 记一笔 / 编辑表单。快速流程：输入金额 → 点类别 → 保存（或按 Enter）。
 */
export function TxForm({ categories, initial, quick, onSubmit, onDelete }: Props) {
  const [type, setType] = useState<TxType>(initial?.type ?? 'expense')
  const [amount, setAmount] = useState(initial ? centsToInput(initial.amountCents) : '')
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? '')
  const [date, setDate] = useState(initial?.date ?? todayStr())
  const [note, setNote] = useState(initial?.note ?? '')
  const [more, setMore] = useState(!quick)
  const amountRef = useRef<HTMLInputElement>(null)
  const saveRef = useRef<HTMLButtonElement>(null)

  const cents = parseAmount(amount)
  const visible = categories.filter((c) => c.type === type && (!c.archived || c.id === categoryId))
  const valid = cents !== null && visible.some((c) => c.id === categoryId)

  function submit() {
    if (!valid) return
    onSubmit({ type, amountCents: cents!, categoryId, date, note: note.trim() })
    if (quick) {
      setAmount('')
      setNote('')
      setCategoryId('')
      setDate(todayStr())
      amountRef.current?.focus()
    }
  }

  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <div className="segmented" role="radiogroup" aria-label="收支类型">
        {(['expense', 'income'] as const).map((t) => (
          <button
            type="button"
            key={t}
            role="radio"
            aria-checked={type === t}
            className={type === t ? 'seg active' : 'seg'}
            onClick={() => {
              setType(t)
              setCategoryId('')
            }}
          >
            {t === 'expense' ? '支出' : '收入'}
          </button>
        ))}
      </div>
      <div className="amount-input">
        <span className="muted">RM</span>
        <input
          ref={amountRef}
          className="input"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0.00"
          aria-label="金额"
          autoFocus={quick}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </div>
      <div className="chips" role="radiogroup" aria-label="类别">
        {visible.map((c) => (
          <button
            type="button"
            key={c.id}
            role="radio"
            aria-checked={categoryId === c.id}
            className={categoryId === c.id ? 'chip active' : 'chip'}
            onClick={() => {
              setCategoryId(c.id)
              // 选好类别后焦点移到「保存」，再按 Enter 就保存
              if (cents !== null) setTimeout(() => saveRef.current?.focus())
            }}
          >
            <CategoryIcon icon={c.icon} size={18} />
            {c.name}
          </button>
        ))}
      </div>
      {more ? (
        <div className="row gap">
          <label className="field grow">
            日期
            <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </label>
          <label className="field grow" style={{ flexBasis: '60%' }}>
            备注
            <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="可选" />
          </label>
        </div>
      ) : (
        <button type="button" className="btn-icon small" style={{ alignSelf: 'flex-start' }} onClick={() => setMore(true)}>
          + 日期 / 备注
        </button>
      )}
      <div className="row gap">
        {onDelete && (
          <button type="button" className="btn btn-danger" onClick={onDelete}>
            删除
          </button>
        )}
        <button ref={saveRef} type="submit" className="btn btn-primary grow btn-lg" disabled={!valid}>
          保存
        </button>
      </div>
    </form>
  )
}
