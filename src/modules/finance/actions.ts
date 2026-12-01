import { createDoc, patchDoc, putDoc, removeDoc } from '../../core/db'
import { COLLECTIONS, FINANCE_BUDGET_DOC_ID, currentVersion, type FinanceBudget, type FinanceCategory, type FinanceTransaction } from '../../schema'
import type { TxDraft } from './TxForm'

const C = COLLECTIONS

export const addTransaction = (uid: string, d: TxDraft) => createDoc<FinanceTransaction>(uid, C.financeTransactions, d)
export const updateTransaction = (uid: string, id: string, d: TxDraft) =>
  patchDoc<FinanceTransaction>(uid, C.financeTransactions, id, d)
export const deleteTransaction = (uid: string, id: string) => removeDoc(uid, C.financeTransactions, id)

export const addCategory = (uid: string, c: Omit<FinanceCategory, 'id' | 'schemaVersion' | 'createdAt' | 'updatedAt'>) =>
  createDoc<FinanceCategory>(uid, C.financeCategories, c)
export const updateCategory = (uid: string, id: string, patch: Partial<FinanceCategory>) =>
  patchDoc<FinanceCategory>(uid, C.financeCategories, id, patch)

export function saveBudget(uid: string, existing: FinanceBudget | null, patch: Pick<FinanceBudget, 'monthlyCents' | 'byCategory' | 'warnRatio'>) {
  const now = Date.now()
  return putDoc<FinanceBudget>(uid, C.financeBudgets, {
    id: FINANCE_BUDGET_DOC_ID,
    schemaVersion: currentVersion(C.financeBudgets),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    ...patch,
  })
}
