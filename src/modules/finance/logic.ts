/** 记账模块的纯函数（无 Firebase 依赖，方便测试） */
import { addMonthsToMonth, daysInMonth, monthOf } from '../../core/dates'
import { formatRM } from '../../core/money'
import type { AssetAccount, FinanceBudget, FinanceCategory, FinanceTransaction } from '../../schema'

export interface MonthSummary {
  month: string
  income: number
  expense: number
  net: number
  /** 各类别支出（分），key = categoryId */
  expenseByCategory: Record<string, number>
  incomeByCategory: Record<string, number>
  count: number
}

export function summarizeMonth(txs: FinanceTransaction[], month: string): MonthSummary {
  const s: MonthSummary = { month, income: 0, expense: 0, net: 0, expenseByCategory: {}, incomeByCategory: {}, count: 0 }
  for (const t of txs) {
    if (monthOf(t.date) !== month) continue
    s.count++
    const bucket = t.type === 'expense' ? s.expenseByCategory : s.incomeByCategory
    bucket[t.categoryId] = (bucket[t.categoryId] ?? 0) + t.amountCents
    if (t.type === 'expense') s.expense += t.amountCents
    else s.income += t.amountCents
  }
  s.net = s.income - s.expense
  return s
}

/** 最近 n 个月（含 endMonth）的收支，用于趋势图 */
export function monthlyTrend(txs: FinanceTransaction[], endMonth: string, n = 6) {
  const months = Array.from({ length: n }, (_, i) => addMonthsToMonth(endMonth, i - n + 1))
  return months.map((m) => {
    const s = summarizeMonth(txs, m)
    return { month: m, label: `${Number(m.slice(5))}月`, income: s.income / 100, expense: s.expense / 100 }
  })
}

/** 当月每日累计支出（趋势），可与上月同日比较 */
export function dailyCumulative(txs: FinanceTransaction[], month: string) {
  const days = daysInMonth(month)
  const perDay = new Array(days).fill(0)
  for (const t of txs) {
    if (t.type !== 'expense' || monthOf(t.date) !== month) continue
    perDay[Number(t.date.slice(8)) - 1] += t.amountCents
  }
  let acc = 0
  return perDay.map((c, i) => {
    acc += c
    return { day: i + 1, cents: acc }
  })
}

export interface Comparison {
  current: number
  previous: number
  diff: number
  /** 变化百分比；上月为 0 时为 null */
  pct: number | null
}

export function compare(current: number, previous: number): Comparison {
  return { current, previous, diff: current - previous, pct: previous === 0 ? null : (current - previous) / previous }
}

export interface BudgetLine {
  key: string
  label: string
  spent: number
  limit: number
  ratio: number
  level: 'ok' | 'warn' | 'over'
}

/** 计算预算使用情况，超支/接近上限的排在前面 */
export function budgetStatus(
  budget: FinanceBudget | null,
  summary: MonthSummary,
  categories: FinanceCategory[],
): BudgetLine[] {
  if (!budget) return []
  const warn = budget.warnRatio || 0.8
  const lines: BudgetLine[] = []
  const mk = (key: string, label: string, spent: number, limit: number): BudgetLine => {
    const ratio = limit > 0 ? spent / limit : 0
    return { key, label, spent, limit, ratio, level: ratio > 1 ? 'over' : ratio >= warn ? 'warn' : 'ok' }
  }
  if (budget.monthlyCents && budget.monthlyCents > 0) lines.push(mk('total', '本月总预算', summary.expense, budget.monthlyCents))
  for (const [catId, limit] of Object.entries(budget.byCategory ?? {})) {
    if (!limit) continue
    const cat = categories.find((c) => c.id === catId)
    lines.push(mk(catId, cat ? cat.name : '（已删除类别）', summary.expenseByCategory[catId] ?? 0, limit))
  }
  return lines
}

export function budgetAlerts(lines: BudgetLine[]): string[] {
  return lines
    .filter((l) => l.level !== 'ok')
    .map((l) =>
      l.level === 'over'
        ? `${l.label}已超支 ${formatRM(l.spent - l.limit)}`
        : `${l.label}已用 ${Math.round(l.ratio * 100)}%`,
    )
}

/** 搜索：备注、类别名、金额（输入 12 或 12.5 都能找到 RM12.50） */
export function searchTransactions(txs: FinanceTransaction[], q: string, categories: FinanceCategory[]) {
  const query = q.trim().toLowerCase()
  if (!query) return txs
  const catName = new Map(categories.map((c) => [c.id, c.name.toLowerCase()]))
  return txs.filter((t) => {
    const amount = (t.amountCents / 100).toFixed(2)
    return (
      t.note.toLowerCase().includes(query) ||
      (catName.get(t.categoryId) ?? '').includes(query) ||
      amount.startsWith(query) ||
      t.date.includes(query)
    )
  })
}

export function sortTransactions(txs: FinanceTransaction[]) {
  return [...txs].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
}

export function transactionsCsvRows(txs: FinanceTransaction[], categories: FinanceCategory[]) {
  const cat = new Map(categories.map((c) => [c.id, c.name]))
  return [
    ['日期', '类型', '类别', '金额 (RM)', '备注'],
    ...sortTransactions(txs).map((t) => [
      t.date,
      t.type === 'expense' ? '支出' : '收入',
      cat.get(t.categoryId) ?? '',
      (t.type === 'expense' ? -t.amountCents : t.amountCents) / 100,
      t.note,
    ]),
  ]
}

// ---------- 连动资产账户余额 ----------

/** 能连动的账户：未归档、RM 账户（美元账户不自动扣，避免换汇误差） */
export function linkableAccounts<T extends Pick<AssetAccount, 'archived' | 'currency'>>(accounts: T[]): T[] {
  return accounts.filter((a) => !a.archived && a.currency === 'MYR')
}

type TxLike = Pick<FinanceTransaction, 'type' | 'amountCents' | 'accountId'>

/**
 * 一笔记录对账户余额的影响（分）。
 * 一般账户：支出 → 减少、收入 → 增加。负债账户（信用卡）存的是欠款：支出 → 欠款增加、收入（还款）→ 减少。
 */
export function txEffect(t: TxLike | null, accounts: Pick<AssetAccount, 'id' | 'kind' | 'currency'>[]): Record<string, number> {
  if (!t?.accountId) return {}
  const a = accounts.find((x) => x.id === t.accountId)
  if (!a || a.currency !== 'MYR') return {}
  const sign = (t.type === 'expense' ? -1 : 1) * (a.kind === 'debt' ? -1 : 1)
  return { [a.id]: sign * t.amountCents }
}

/** 从 prev（旧记录，新增时 null）变成 next（新记录，删除时 null），各账户余额要加减多少。不含 0。 */
export function balanceDeltas(prev: TxLike | null, next: TxLike | null, accounts: Pick<AssetAccount, 'id' | 'kind' | 'currency'>[]): Record<string, number> {
  const out: Record<string, number> = {}
  for (const [id, v] of Object.entries(txEffect(prev, accounts))) out[id] = (out[id] ?? 0) - v
  for (const [id, v] of Object.entries(txEffect(next, accounts))) out[id] = (out[id] ?? 0) + v
  for (const id of Object.keys(out)) if (out[id] === 0) delete out[id]
  return out
}
