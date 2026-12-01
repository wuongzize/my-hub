import { useEffect, useRef, useState } from 'react'
import { centsToInput } from '../../core/money'
import type { AssetAccount, AssetCurrency, AssetKind } from '../../schema'
import type { AccountDraft } from './actions'
import { KindIcon } from './icons'
import { KINDS, KIND_LABEL, TEMPLATES, parseBalance } from './logic'

interface Props {
  initial?: AssetAccount
  onSubmit: (d: AccountDraft) => void
  onDelete?: () => void
}

/** 新增 / 编辑账户。编辑时焦点直接在余额，方便「打开 → 改数字 → 保存」。 */
export function AccountForm({ initial, onSubmit, onDelete }: Props) {
  const [name, setName] = useState(initial?.name ?? '')
  const [kind, setKind] = useState<AssetKind>(initial?.kind ?? 'bank')
  const [currency, setCurrency] = useState<AssetCurrency>(initial?.currency ?? 'MYR')
  const [balance, setBalance] = useState(initial ? centsToInput(initial.balanceCents) : '')
  const [note, setNote] = useState(initial?.note ?? '')
  const balanceRef = useRef<HTMLInputElement>(null)
  // 对话框打开时会把焦点放到第一个按钮，所以等它打开后再聚焦余额
  useEffect(() => {
    if (!initial) return
    const t = setTimeout(() => balanceRef.current?.focus())
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const cents = parseBalance(balance)
  const valid = name.trim() !== '' && cents !== null

  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault()
        if (valid) onSubmit({ name: name.trim(), kind, currency, balanceCents: cents!, note: note.trim() })
      }}
    >
      {!initial && (
        <div className="chips" aria-label="快速选择">
          {TEMPLATES.map((t) => (
            <button
              type="button"
              key={t.name}
              className={name === t.name ? 'chip active' : 'chip'}
              onClick={() => {
                setName(t.name)
                setKind(t.kind)
                setCurrency(t.currency)
              }}
            >
              <KindIcon kind={t.kind} size={18} />
              {t.name}
            </button>
          ))}
        </div>
      )}
      <label className="field">
        名称
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="例如：Maybank 储蓄、Moomoo 美股" />
      </label>
      <div className="row gap">
        <label className="field grow">
          种类
          <select className="input" value={kind} onChange={(e) => setKind(e.target.value as AssetKind)}>
            {KINDS.map((k) => (
              <option key={k} value={k}>
                {KIND_LABEL[k]}
              </option>
            ))}
          </select>
        </label>
        <div className="field grow">
          货币
          <div className="segmented" role="radiogroup" aria-label="货币">
            {(['MYR', 'USD'] as const).map((c) => (
              <button type="button" key={c} role="radio" aria-checked={currency === c} className={currency === c ? 'seg active' : 'seg'} onClick={() => setCurrency(c)}>
                {c === 'MYR' ? 'RM' : 'US$'}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="amount-input">
        <span className="muted">{currency === 'MYR' ? 'RM' : 'US$'}</span>
        <input
          className="input"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0.00"
          aria-label={kind === 'debt' ? '欠款' : '余额'}
          ref={balanceRef}
          onFocus={(e) => e.target.select()}
          value={balance}
          onChange={(e) => setBalance(e.target.value)}
        />
      </div>
      <p className="small muted" style={{ margin: 0 }}>
        {kind === 'stock' ? '填券商 app 里这个户口现在的总值（股票市值 + 现金）。' : kind === 'debt' ? '负债填正数，会从总资产扣掉。' : '填现在的余额。'}
        {currency === 'MYR' && kind !== 'stock' && '记账时选这个账户，余额会自动加减。'}
      </p>
      <label className="field">
        备注
        <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="可选" />
      </label>
      <div className="row gap">
        {onDelete && (
          <button type="button" className="btn btn-danger" onClick={onDelete}>
            删除
          </button>
        )}
        <button type="submit" className="btn btn-primary grow btn-lg" disabled={!valid}>
          保存
        </button>
      </div>
    </form>
  )
}
