/**
 * 所有 Firestore 集合名的唯一来源。路径一律是 users/{uid}/<集合名>/{docId}。
 * 命名规则：<moduleId>_<复数名词>，避免不同模块撞名。
 * 新增集合时：在这里登记 → 在 migrations.ts 里登记版本 → 模块定义的 collections 里列出（才会进全局备份）。
 */
export const COLLECTIONS = {
  coreSettings: 'core_settings',
  corePushDevices: 'core_push_devices',
  assetsAccounts: 'assets_accounts',
  assetsSnapshots: 'assets_snapshots',
  assetsSettings: 'assets_settings',
  financeTransactions: 'finance_transactions',
  financeCategories: 'finance_categories',
  financeBudgets: 'finance_budgets',
  studyPlans: 'study_plans',
  studySettings: 'study_settings',
  todoTasks: 'todo_tasks',
  todoProjects: 'todo_projects',
} as const

export type CollectionName = (typeof COLLECTIONS)[keyof typeof COLLECTIONS]
