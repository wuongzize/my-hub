import { createDoc, incrementDoc, patchDoc, putDoc, removeDoc } from '../../core/db'
import { COLLECTIONS, FINANCE_BUDGET_DOC_ID, currentVersion, type AssetAccount, type FinanceBudget, type FinanceCategory, type FinanceTransaction } from '../../schema'
import { balanceDeltas } from './logic'
import type { TxDraft } from './TxForm'

const C = COLLECTIONS
type Acc = Pick<AssetAccount, 'id' | 'kind' | 'currency'>

/** 按记录变化调整资产账户余额（increment，离线 / 多设备都安全） */
function applyBalances(uid: string, prev: TxDraft | null, next: TxDraft | null, accounts: Acc[]) {
  const now = Date.now()
  for (const [id, delta] of Object.entries(balanceDeltas(prev, next, accounts))) {
    incrementDoc(uid, C.assetsAccounts, id, { balanceCents: delta }, { balanceAt: now })
  }
}

export function addTransaction(uid: string, d: TxDraft, accounts: Acc[]) {
  createDoc<FinanceTransaction>(uid, C.financeTransactions, d)
  applyBalances(uid, null, d, accounts)
}

export function updateTransaction(uid: string, prev: FinanceTransaction, d: TxDraft, accounts: Acc[]) {
  patchDoc<FinanceTransaction>(uid, C.financeTransactions, prev.id, d)
  applyBalances(uid, prev, d, accounts)
}

export function deleteTransaction(uid: string, tx: FinanceTransaction, accounts: Acc[]) {
  removeDoc(uid, C.financeTransactions, tx.id)
  applyBalances(uid, tx, null, accounts)
}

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
