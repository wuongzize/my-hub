import { COLLECTIONS, type CollectionName } from './collections'
import { ASSETS_ACCOUNT_VERSION, ASSETS_SETTINGS_VERSION, ASSETS_SNAPSHOT_VERSION } from './assets'
import { CORE_PUSH_DEVICE_VERSION, CORE_SETTINGS_VERSION } from './settings'
import { FINANCE_BUDGET_VERSION, FINANCE_CATEGORY_VERSION, FINANCE_TRANSACTION_VERSION } from './finance'
import { STUDY_PLAN_VERSION, STUDY_SETTINGS_VERSION } from './study'
import { TODO_PROJECT_VERSION, TODO_TASK_VERSION } from './todo'

type RawDoc = Record<string, unknown>

// ---- v1 → v2：换成暖调自然绿主题（2026-12） ----
/** 旧的默认 emoji → 线条图标 key */
const ICON_V2: Record<string, string> = {
  '🍜': 'food', '☕': 'coffee', '🚌': 'transport', '🛍️': 'shopping', '🛍': 'shopping', '🎮': 'fun', '🧾': 'bills',
  '📚': 'study', '📦': 'other', '💼': 'salary', '💵': 'cash', '✨': 'sparkle', '🏷️': 'tag', '🏠': 'home',
}
/** 旧的默认（鲜艳）颜色 → 大地色。只换没被改过的默认值。 */
const COLOR_V2: Record<string, string> = {
  '#f97316': '#d08a4e', '#0ea5e9': '#5f8a84', '#ec4899': '#b0697a', '#8b5cf6': '#8a76a0', '#64748b': '#7b7d63',
  '#14b8a6': '#6f8f4e', '#a3a3a3': '#a39b85', '#10b981': '#5a8545', '#22c55e': '#9bb07f', '#84cc16': '#d9a53f',
  '#eab308': '#d9a53f', '#ef4444': '#c2603c', '#6366f1': '#6f8aa6', '#3b82f6': '#6f8aa6', '#f59e0b': '#d9a53f',
}
const earthy = (c: unknown) => (typeof c === 'string' ? (COLOR_V2[c.toLowerCase()] ?? c) : c)
const iconKey = (i: unknown) => (typeof i === 'string' ? (ICON_V2[i] ?? i) : i)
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
  [COLLECTIONS.corePushDevices]: { current: CORE_PUSH_DEVICE_VERSION, migrations: {} },
  [COLLECTIONS.assetsAccounts]: { current: ASSETS_ACCOUNT_VERSION, migrations: {} },
  [COLLECTIONS.assetsSnapshots]: { current: ASSETS_SNAPSHOT_VERSION, migrations: {} },
  [COLLECTIONS.assetsSettings]: { current: ASSETS_SETTINGS_VERSION, migrations: {} },
  [COLLECTIONS.financeTransactions]: {
    current: FINANCE_TRANSACTION_VERSION,
    // v1 → v2：旧记录不连动任何账户
    migrations: { 1: (d) => ({ ...d, accountId: d.accountId ?? null }) },
  },
  [COLLECTIONS.financeCategories]: {
    current: FINANCE_CATEGORY_VERSION,
    migrations: { 1: (d) => ({ ...d, icon: iconKey(d.icon), color: earthy(d.color) }) },
  },
  [COLLECTIONS.financeBudgets]: { current: FINANCE_BUDGET_VERSION, migrations: {} },
  [COLLECTIONS.studyPlans]: { current: STUDY_PLAN_VERSION, migrations: {} },
  [COLLECTIONS.studySettings]: { current: STUDY_SETTINGS_VERSION, migrations: {} },
  [COLLECTIONS.todoTasks]: { current: TODO_TASK_VERSION, migrations: {} },
  [COLLECTIONS.todoProjects]: {
    current: TODO_PROJECT_VERSION,
    migrations: { 1: (d) => ({ ...d, color: earthy(d.color) }) },
  },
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
