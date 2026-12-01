import { describe, expect, it } from 'vitest'
import type { FinanceBudget, FinanceCategory, FinanceTransaction } from '../../schema'
import { budgetAlerts, budgetStatus, compare, dailyCumulative, monthlyTrend, searchTransactions, summarizeMonth, transactionsCsvRows } from './logic'

let n = 0
const tx = (p: Partial<FinanceTransaction>): FinanceTransaction => ({
  id: 't' + n++,
  schemaVersion: 1,
  createdAt: n,
  updatedAt: n,
  type: 'expense',
  amountCents: 1000,
  categoryId: 'food',
  date: '2026-12-01',
  note: '',
  ...p,
})
const cat = (id: string, name: string): FinanceCategory => ({ id, name, schemaVersion: 1, createdAt: 0, updatedAt: 0, type: 'expense', icon: '🍜', color: '#f00', order: 0, archived: false })
const cats = [cat('food', '餐饮'), cat('bus', '交通')]

const txs = [
  tx({ amountCents: 1250, note: 'nasi lemak' }),
  tx({ amountCents: 500, categoryId: 'bus', date: '2026-12-03' }),
  tx({ type: 'income', amountCents: 100000, categoryId: 'salary', date: '2026-12-05' }),
  tx({ amountCents: 2000, date: '2026-11-20' }),
]

describe('finance logic', () => {
  it('summarizes a month', () => {
    const s = summarizeMonth(txs, '2026-12')
    expect(s).toMatchObject({ expense: 1750, income: 100000, net: 98250, count: 3 })
    expect(s.expenseByCategory).toEqual({ food: 1250, bus: 500 })
  })

  it('builds 6-month trend ending at month', () => {
    const t = monthlyTrend(txs, '2026-12', 6)
    expect(t.map((x) => x.month)).toEqual(['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'])
    expect(t[4].expense).toBe(20)
    expect(t[5]).toMatchObject({ expense: 17.5, income: 1000, label: '12月' })
  })

  it('daily cumulative expense', () => {
    const d = dailyCumulative(txs, '2026-12')
    expect(d).toHaveLength(31)
    expect(d[0].cents).toBe(1250)
    expect(d[2].cents).toBe(1750)
    expect(d[30].cents).toBe(1750)
  })

  it('compares months', () => {
    expect(compare(1750, 2000)).toEqual({ current: 1750, previous: 2000, diff: -250, pct: -0.125 })
    expect(compare(100, 0).pct).toBeNull()
  })

  it('computes budget status and alerts', () => {
    const budget = { monthlyCents: 2000, byCategory: { food: 1000, bus: 600 }, warnRatio: 0.8 } as unknown as FinanceBudget
    const lines = budgetStatus(budget, summarizeMonth(txs, '2026-12'), cats)
    expect(lines.map((l) => [l.key, l.level])).toEqual([
      ['total', 'warn'],
      ['food', 'over'],
      ['bus', 'warn'],
    ])
    expect(budgetAlerts(lines)).toEqual(['本月总预算已用 88%', '🍜 餐饮已超支 RM 2.50', '🍜 交通已用 83%'])
    expect(budgetStatus(null, summarizeMonth(txs, '2026-12'), cats)).toEqual([])
  })

  it('searches by note, category, amount, date', () => {
    expect(searchTransactions(txs, 'nasi', cats)).toHaveLength(1)
    expect(searchTransactions(txs, '交通', cats)).toHaveLength(1)
    expect(searchTransactions(txs, '12.5', cats)).toHaveLength(1)
    expect(searchTransactions(txs, '2026-11', cats)).toHaveLength(1)
    expect(searchTransactions(txs, '  ', cats)).toHaveLength(4)
  })

  it('exports CSV rows sorted newest first with signed amounts', () => {
    const rows = transactionsCsvRows(txs, cats)
    expect(rows[0]).toEqual(['日期', '类型', '类别', '金额 (RM)', '备注'])
    expect(rows[1]).toEqual(['2026-12-05', '收入', '', 1000, ''])
    expect(rows[4]).toEqual(['2026-11-20', '支出', '餐饮', -20, ''])
  })
})
