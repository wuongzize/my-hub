import { useState } from 'react'
import { Card, Modal, Empty } from '../../../components/ui'
import { useUid } from '../../../core/auth'
import { downloadFile, toCsv } from '../../../core/csv'
import { currentMonth, monthOf } from '../../../core/dates'
import { formatRM } from '../../../core/money'
import type { FinanceTransaction } from '../../../schema'
import { deleteTransaction, updateTransaction } from '../actions'
import { MonthPicker, TxList } from '../components'
import { useAllTransactions, useCategories, useLinkableAccounts } from '../hooks'
import { searchTransactions, sortTransactions, transactionsCsvRows } from '../logic'
import { TxForm } from '../TxForm'

export function RecordsView() {
  const uid = useUid()
  const [month, setMonth] = useState(currentMonth())
  const [allMonths, setAllMonths] = useState(false)
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<FinanceTransaction | null>(null)
  const { data: categories } = useCategories()
  const { linkable, all: accounts } = useLinkableAccounts()
  // 个人用量不大，直接订阅全部交易，搜索可以跨月份
  const { data: all, loading } = useAllTransactions()
  const scoped = allMonths ? all : all.filter((t) => monthOf(t.date) === month)
  const list = sortTransactions(searchTransactions(scoped, q, categories))
  const total = list.reduce((s, t) => s + (t.type === 'expense' ? -t.amountCents : t.amountCents), 0)

  function exportCsv() {
    const name = allMonths ? 'all' : month
    downloadFile(`my-hub-finance-${name}.csv`, toCsv(transactionsCsvRows(list, categories)), 'text/csv;charset=utf-8')
  }

  return (
    <>
      <Card>
        <input className="input" type="search" placeholder="搜索备注、类别、金额、日期" aria-label="搜索记录" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="row gap between">
          {allMonths ? <strong>全部月份</strong> : <MonthPicker month={month} onChange={setMonth} />}
          <label className="row gap small">
            <input type="checkbox" checked={allMonths} onChange={(e) => setAllMonths(e.target.checked)} />
            全部月份
          </label>
        </div>
        <div className="row between small muted">
          <span>
            {list.length} 笔 · 净额 {formatRM(total)}
          </span>
          <button className="btn btn-sm" onClick={exportCsv} disabled={!list.length}>
            导出 CSV
          </button>
        </div>
      </Card>
      <Card>
        {loading ? <p className="empty">载入中…</p> : list.length ? <TxList txs={list} categories={categories} accounts={accounts} onSelect={setEditing} /> : <Empty>没有记录</Empty>}
      </Card>
      {editing && (
        <Modal title="编辑记录" onClose={() => setEditing(null)}>
          <TxForm
            categories={categories}
            accounts={linkable}
            initial={editing}
            onSubmit={(d) => {
              updateTransaction(uid, editing, d, accounts)
              setEditing(null)
            }}
            onDelete={() => {
              if (confirm('确定删除这笔记录？')) {
                deleteTransaction(uid, editing, accounts)
                setEditing(null)
              }
            }}
          />
        </Modal>
      )}
    </>
  )
}
