import type { FinanceCategory, NewDoc } from '../../schema'

/** 首次使用时建立的默认类别。用固定 id，多台设备同时初始化也不会重复。 */
export const DEFAULT_CATEGORIES: (NewDoc<FinanceCategory> & { id: string })[] = [
  { id: 'exp-food', name: '餐饮', type: 'expense', icon: 'food', color: '#d08a4e', order: 0, archived: false },
  { id: 'exp-transport', name: '交通', type: 'expense', icon: 'transport', color: '#5f8a84', order: 1, archived: false },
  { id: 'exp-shopping', name: '购物', type: 'expense', icon: 'shopping', color: '#b0697a', order: 2, archived: false },
  { id: 'exp-fun', name: '娱乐', type: 'expense', icon: 'fun', color: '#8a76a0', order: 3, archived: false },
  { id: 'exp-bills', name: '账单', type: 'expense', icon: 'bills', color: '#7b7d63', order: 4, archived: false },
  { id: 'exp-study', name: '学业', type: 'expense', icon: 'study', color: '#6f8f4e', order: 5, archived: false },
  { id: 'exp-other', name: '其他', type: 'expense', icon: 'other', color: '#a39b85', order: 6, archived: false },
  { id: 'inc-salary', name: '薪水', type: 'income', icon: 'salary', color: '#5a8545', order: 0, archived: false },
  { id: 'inc-allowance', name: '零用钱', type: 'income', icon: 'cash', color: '#9bb07f', order: 1, archived: false },
  { id: 'inc-other', name: '其他收入', type: 'income', icon: 'sparkle', color: '#d9a53f', order: 2, archived: false },
]

export const CATEGORY_COLORS = ['#d08a4e', '#5f8a84', '#b0697a', '#8a76a0', '#7b7d63', '#6f8f4e', '#d9a53f', '#c2603c', '#6f8aa6', '#a39b85']
