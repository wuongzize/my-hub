/**
 * 所有 Firestore 文档的公共字段。
 *
 * 约定（见 CLAUDE.md「数据结构」）：
 * - 时间戳一律用 epoch 毫秒（number），不用 Firestore Timestamp，方便 JSON 备份/导入。
 * - 「某一天」用本地日期字符串 'YYYY-MM-DD'，「某个时刻」用 'HH:mm'。
 * - 金额一律用整数「分」（sen），避免浮点误差。
 * - `id` 等于 Firestore 文档 id，读取时由转换器填入；写入时不会存进文档。
 */
export interface BaseDoc {
  id: string
  /** 文档结构版本。改动结构时 +1，并在 migrations.ts 里加迁移函数。 */
  schemaVersion: number
  createdAt: number
  updatedAt: number
}

/** 新建文档时用的输入类型：不含 id 和自动字段 */
export type NewDoc<T extends BaseDoc> = Omit<T, 'id' | 'schemaVersion' | 'createdAt' | 'updatedAt'>
