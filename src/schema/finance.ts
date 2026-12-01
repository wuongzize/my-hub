import type { BaseDoc } from './common'

/** 记账模块（moduleId: finance）的数据结构 */

/** v2：加 accountId（连动资产账户余额） */
export const FINANCE_TRANSACTION_VERSION = 2
/** v2：icon 改存线条图标 key；默认类别换成大地色（见 migrations.ts） */
export const FINANCE_CATEGORY_VERSION = 2
export const FINANCE_BUDGET_VERSION = 1

export type TxType = 'expense' | 'income'

/** users/{uid}/finance_transactions/{id} */
export interface FinanceTransaction extends BaseDoc {
  type: TxType
  /** 金额，整数「分」，永远为正数；收入/支出由 type 决定。RM 12.50 → 1250 */
  amountCents: number
  categoryId: string
  /** 本地日期 'YYYY-MM-DD'（Asia/Singapore 等设备时区） */
  date: string
  note: string
  /**
   * v2：从哪个资产账户付 / 存进哪个账户（assets_accounts 的 id），null = 不连动。
   * 保存、编辑、删除记录时会用 increment 调整该账户的 balanceCents（见 finance/logic.ts: balanceDeltas）
   */
  accountId: string | null
}

/** users/{uid}/finance_categories/{id} */
export interface FinanceCategory extends BaseDoc {
  name: string
  type: TxType
  /** 线条图标 key（modules/finance/categoryIcons.tsx），不认识的值当文字（emoji）显示 */
  icon: string
  /** CSS 颜色，用于图表 */
  color: string
  order: number
  /** 归档后不再出现在快速记账里，但旧记录仍可显示 */
  archived: boolean
}

/** users/{uid}/finance_budgets/default —— 每月重复使用的预算设置 */
export interface FinanceBudget extends BaseDoc {
  /** 每月总支出预算（分），null = 不设 */
  monthlyCents: number | null
  /** 各类别每月预算（分），key = categoryId */
  byCategory: Record<string, number>
  /** 用到多少比例时开始提醒（0~1），默认 0.8 */
  warnRatio: number
}

export const FINANCE_BUDGET_DOC_ID = 'default'
