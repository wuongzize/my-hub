import { where } from 'firebase/firestore'
import { useEffect } from 'react'
import { useUid } from '../../core/auth'
import { seedDocs, useCollection, useDocument } from '../../core/db'
import { monthRange } from '../../core/dates'
import {
  COLLECTIONS,
  FINANCE_BUDGET_DOC_ID,
  type FinanceBudget,
  type FinanceCategory,
  type FinanceTransaction,
} from '../../schema'
import { useAccounts } from '../assets/hooks'
import { DEFAULT_CATEGORIES } from './defaults'
import { linkableAccounts } from './logic'

const C = COLLECTIONS

/** 所有类别（含已归档），按 order 排序。服务器确认集合为空时自动建立默认类别。 */
export function useCategories() {
  const uid = useUid()
  const state = useCollection<FinanceCategory>(C.financeCategories)
  const needsSeed = !state.loading && !state.fromCache && state.data.length === 0
  useEffect(() => {
    if (!needsSeed) return
    seedDocs<FinanceCategory>(uid, C.financeCategories, DEFAULT_CATEGORIES)
  }, [needsSeed, uid])
  const data = [...state.data].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name))
  return { ...state, data }
}

/** 某个日期范围（含）内的交易。月份 'YYYY-MM'。 */
export function useTransactionsInMonths(startMonth: string, endMonth: string) {
  const start = monthRange(startMonth).start
  const end = monthRange(endMonth).end
  return useCollection<FinanceTransaction>(
    C.financeTransactions,
    [where('date', '>=', start), where('date', '<=', end)],
    `${start}~${end}`,
  )
}

export function useAllTransactions() {
  return useCollection<FinanceTransaction>(C.financeTransactions)
}

export function useBudget() {
  return useDocument<FinanceBudget>(C.financeBudgets, FINANCE_BUDGET_DOC_ID)
}

/** 资产模块里可以连动记账的账户（RM、未归档），按顺序。另回传全部账户（显示旧记录的账户名用） */
export function useLinkableAccounts() {
  const { data } = useAccounts()
  const all = [...data].sort((a, b) => a.order - b.order || a.createdAt - b.createdAt)
  return { linkable: linkableAccounts(all), all }
}
