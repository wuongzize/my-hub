import { COLLECTIONS, type CollectionName } from './collections'
import { CORE_SETTINGS_VERSION } from './settings'
import { FINANCE_BUDGET_VERSION, FINANCE_CATEGORY_VERSION, FINANCE_TRANSACTION_VERSION } from './finance'
import { TODO_PROJECT_VERSION, TODO_TASK_VERSION } from './todo'

type RawDoc = Record<string, unknown>
/** 把 vN 的文档变成 vN+1 */
type Migration = (doc: RawDoc) => RawDoc

interface CollectionSchema {
  current: number
  /** migrations[n] 把版本 n 升级到 n+1。例：{ 1: (d) => ({ ...d, newField: '' }) } */
  migrations: Record<number, Migration>
}

/**
 * 每个集合的当前版本与迁移函数。
 * 读取（转换器）和导入备份时都会自动跑迁移，所以旧数据可以无痛升级。
 */
export const SCHEMAS: Record<CollectionName, CollectionSchema> = {
  [COLLECTIONS.coreSettings]: { current: CORE_SETTINGS_VERSION, migrations: {} },
  [COLLECTIONS.financeTransactions]: { current: FINANCE_TRANSACTION_VERSION, migrations: {} },
  [COLLECTIONS.financeCategories]: { current: FINANCE_CATEGORY_VERSION, migrations: {} },
  [COLLECTIONS.financeBudgets]: { current: FINANCE_BUDGET_VERSION, migrations: {} },
  [COLLECTIONS.todoTasks]: { current: TODO_TASK_VERSION, migrations: {} },
  [COLLECTIONS.todoProjects]: { current: TODO_PROJECT_VERSION, migrations: {} },
}

export class SchemaTooNewError extends Error {}

/** 把任意旧版本的文档升级到当前版本。没有 schemaVersion 的视为 v1。 */
export function migrateDoc(collection: CollectionName, doc: RawDoc): RawDoc {
  const schema = SCHEMAS[collection]
  let version = typeof doc.schemaVersion === 'number' ? doc.schemaVersion : 1
  if (version > schema.current) {
    throw new SchemaTooNewError(
      `${collection} 文档版本 v${version} 比程序支持的 v${schema.current} 新，请更新 app`,
    )
  }
  let out: RawDoc = { ...doc, schemaVersion: version }
  while (version < schema.current) {
    const step = schema.migrations[version]
    if (!step) throw new Error(`缺少迁移 ${collection} v${version} → v${version + 1}`)
    out = { ...step(out), schemaVersion: version + 1 }
    version++
  }
  return out
}

export function currentVersion(collection: CollectionName): number {
  return SCHEMAS[collection].current
}
