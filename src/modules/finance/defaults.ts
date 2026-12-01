import type { FinanceCategory, NewDoc } from '../../schema'

/** 首次使用时建立的默认类别。用固定 id，多台设备同时初始化也不会重复。 */
export const DEFAULT_CATEGORIES: (NewDoc<FinanceCategory> & { id: string })[] = [
  { id: 'exp-food', name: '餐饮', type: 'expense', icon: '🍜', color: '#f97316', order: 0, archived: false },
  { id: 'exp-transport', name: '交通', type: 'expense', icon: '🚌', color: '#0ea5e9', order: 1, archived: false },
  { id: 'exp-shopping', name: '购物', type: 'expense', icon: '🛍️', color: '#ec4899', order: 2, archived: false },
  { id: 'exp-fun', name: '娱乐', type: 'expense', icon: '🎮', color: '#8b5cf6', order: 3, archived: false },
  { id: 'exp-bills', name: '账单', type: 'expense', icon: '🧾', color: '#64748b', order: 4, archived: false },
  { id: 'exp-study', name: '学业', type: 'expense', icon: '📚', color: '#14b8a6', order: 5, archived: false },
  { id: 'exp-other', name: '其他', type: 'expense', icon: '📦', color: '#a3a3a3', order: 6, archived: false },
  { id: 'inc-salary', name: '薪水', type: 'income', icon: '💼', color: '#10b981', order: 0, archived: false },
  { id: 'inc-allowance', name: '零用钱', type: 'income', icon: '💵', color: '#22c55e', order: 1, archived: false },
  { id: 'inc-other', name: '其他收入', type: 'income', icon: '✨', color: '#84cc16', order: 2, archived: false },
]

export const CATEGORY_COLORS = ['#f97316', '#0ea5e9', '#ec4899', '#8b5cf6', '#64748b', '#14b8a6', '#eab308', '#ef4444', '#10b981', '#6366f1']
