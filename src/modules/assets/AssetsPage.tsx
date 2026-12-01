import { useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card, Empty, Modal, PageHeader } from '../../components/ui'
import { useUid } from '../../core/auth'
import { currentMonth, monthLabel } from '../../core/dates'
import { formatRM } from '../../core/money'
import { toast } from '../../core/toast'
import type { AssetAccount } from '../../schema'
import { addAccount, deleteAccount, saveFx, updateAccount, type AccountDraft } from './actions'
import { fetchUsdMyr, useAccounts, useAssetSettings, useAutoFx, useSnapshots, useSyncMonthSnapshot } from './hooks'
import { KindIcon } from './icons'
import { KINDS, KIND_LABEL, activeAccounts, ago, changeVsPrevious, computeTotals, formatMoney, formatRate, parseRate, toMyr, trendData } from './logic'
import { AccountForm } from './AccountForm'

export default function AssetsPage() {
  const uid = useUid()
  const accounts = useAccounts()
  const snapshots = useSnapshots()
  const settings = useAssetSettings()
  const rate = settings.data?.usdMyrE4 ?? null
  const list = activeAccounts(accounts.data)
  const hasUsd = list.some((a) => a.currency === 'USD')
  useAutoFx(settings, hasUsd)
  useSyncMonthSnapshot(accounts, snapshots, rate)

  const [editing, setEditing] = useState<AssetAccount | 'new' | null>(null)
  const [fxOpen, setFxOpen] = useState(false)
  const totals = computeTotals(accounts.data, rate)
  const month = currentMonth()
  const change = changeVsPrevious(snapshots.data, month, totals.netCents)
  const trend = trendData(snapshots.data)

  function submit(d: AccountDraft) {
    if (editing === 'new') {
      addAccount(uid, d, (list[list.length - 1]?.order ?? 0) + 1)
      toast(`已添加 ${d.name}`, 'success', 2000)
    } else if (editing) {
      updateAccount(uid, editing, d)
      toast(`已更新 ${d.name}`, 'success', 2000)
    }
    setEditing(null)
  }

  return (
    <div className="page">
      <PageHeader title="资产" />
      <Card title="总资产">
        <div className="big-number" data-testid="net-worth">
          {formatRM(totals.netCents)}
        </div>
        {totals.debtCents > 0 && (
          <div className="small muted">
            资产 {formatRM(totals.assetsCents)} · 负债 {formatRM(totals.debtCents)}
          </div>
        )}
        {change && (
          <div className="small">
            比{monthLabel(change.month).slice(5)}
            <span className={change.diff >= 0 ? 'income' : 'expense'} style={{ fontWeight: 800 }}>
              {' '}
              {change.diff >= 0 ? '多' : '少'} {formatRM(Math.abs(change.diff))}
              {change.pct !== null && `（${change.pct >= 0 ? '+' : ''}${(change.pct * 100).toFixed(1)}%）`}
            </span>
          </div>
        )}
        {hasUsd && (
          <div className="row gap small muted">
            <span data-testid="fx">
              {rate ? `1 USD = ${formatRate(rate)} RM · ${settings.data?.fxMode === 'manual' ? '手动' : '自动'}${settings.data?.fxAt ? ' · ' + ago(settings.data.fxAt) : ''}` : '还没有美元汇率'}
            </span>
            <button className="btn btn-sm" onClick={() => setFxOpen(true)}>
              改汇率
            </button>
          </div>
        )}
        {totals.missingFx.length > 0 && <div className="alert alert-warn small">没有汇率，{totals.missingFx.join('、')} 暂时没算进总资产</div>}
      </Card>

      <Card title="账户" action={<button className="btn btn-sm" onClick={() => setEditing('new')}>+ 添加</button>}>
        {accounts.loading ? (
          <p className="empty">载入中…</p>
        ) : list.length ? (
          <ul className="list">
            {list.map((a) => {
              const myr = a.currency === 'USD' ? toMyr(a.balanceCents, 'USD', rate) : null
              return (
                <li key={a.id} className="list-item" style={{ cursor: 'pointer' }} onClick={() => setEditing(a)}>
                  <span className="tx-icon" style={{ color: a.kind === 'debt' ? 'var(--expense)' : 'var(--primary-ink)' }}>
                    <KindIcon kind={a.kind} />
                  </span>
                  <div className="tx-main">
                    <div>{a.name}</div>
                    <div className="small muted">
                      {KIND_LABEL[a.kind]} · 更新于 {ago(a.balanceAt)}
                      {a.note && ` · ${a.note}`}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className={`tx-amount ${a.kind === 'debt' ? 'expense' : ''}`}>{formatMoney(a.kind === 'debt' ? -a.balanceCents : a.balanceCents, a.currency)}</div>
                    {myr !== null && <div className="small muted">≈ {formatRM(a.kind === 'debt' ? -myr : myr)}</div>}
                  </div>
                </li>
              )
            })}
          </ul>
        ) : (
          <Empty>还没有账户，点「添加」把银行、股票户口等加进来</Empty>
        )}
      </Card>

      {totals.assetsCents > 0 && (
        <Card title="分布">
          <ul className="list">
            {KINDS.filter((k) => k !== 'debt' && totals.byKind[k]).map((k) => {
              const ratio = totals.byKind[k]! / totals.assetsCents
              return (
                <li key={k} className="list-item" style={{ flexWrap: 'wrap', gap: 6 }}>
                  <span className="grow" style={{ fontWeight: 600 }}>
                    {KIND_LABEL[k]}
                  </span>
                  <span className="small muted">{(ratio * 100).toFixed(1)}%</span>
                  <span className="tx-amount">{formatRM(totals.byKind[k]!)}</span>
                  <div className="progress" style={{ flexBasis: '100%' }}>
                    <div style={{ width: `${ratio * 100}%` }} />
                  </div>
                </li>
              )
            })}
          </ul>
        </Card>
      )}

      {trend.length > 0 && (
        <Card title="每月变化">
          {trend.length > 1 ? (
          <div className="chart">
            <ResponsiveContainer>
              <LineChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="label" stroke="var(--muted)" fontSize={12} />
                <YAxis stroke="var(--muted)" fontSize={12} width={56} domain={['auto', 'auto']} />
                <Tooltip formatter={(v) => formatRM(Math.round(Number(v) * 100))} contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)' }} />
                <Line type="monotone" dataKey="total" name="总资产" stroke="var(--primary)" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          ) : (
            <p className="small muted" style={{ margin: 0 }}>
              {trend[0].label}：{formatRM(snapshots.data[0]?.totalMyrCents ?? 0)}。下个月再更新一次余额，就能看到变化曲线。
            </p>
          )}
        </Card>
      )}

      {editing && (
        <Modal title={editing === 'new' ? '添加账户' : '更新账户'} onClose={() => setEditing(null)}>
          <AccountForm
            initial={editing === 'new' ? undefined : editing}
            onSubmit={submit}
            onDelete={
              editing === 'new'
                ? undefined
                : () => {
                    if (confirm(`确定删除「${editing.name}」？以前每月的记录会保留。`)) {
                      deleteAccount(uid, editing.id)
                      setEditing(null)
                    }
                  }
            }
          />
        </Modal>
      )}
      {fxOpen && <FxModal current={rate} onClose={() => setFxOpen(false)} onSave={(r, mode) => saveFx(uid, settings.data, { usdMyrE4: r, fxMode: mode })} />}
    </div>
  )
}

function FxModal({ current, onClose, onSave }: { current: number | null; onClose: () => void; onSave: (rate: number, mode: 'auto' | 'manual') => void }) {
  const [input, setInput] = useState(current ? formatRate(current) : '')
  const [busy, setBusy] = useState(false)
  const parsed = parseRate(input)
  return (
    <Modal title="美元汇率" onClose={onClose}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault()
          if (!parsed) return
          onSave(parsed, 'manual')
          onClose()
        }}
      >
        <label className="field">
          1 USD = ? RM
          <input className="input" inputMode="decimal" value={input} onChange={(e) => setInput(e.target.value)} placeholder="4.4000" />
        </label>
        <button type="submit" className="btn btn-primary" disabled={!parsed}>
          用这个汇率（手动）
        </button>
        <button
          type="button"
          className="btn"
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            const r = await fetchUsdMyr()
            setBusy(false)
            if (!r) return toast('取不到汇率，请稍后再试或手动填写', 'error', 4000)
            onSave(r, 'auto')
            toast(`已更新：1 USD = ${formatRate(r)} RM`, 'success', 2500)
            onClose()
          }}
        >
          {busy ? '取得中…' : '自动更新（每 6 小时）'}
        </button>
      </form>
    </Modal>
  )
}
