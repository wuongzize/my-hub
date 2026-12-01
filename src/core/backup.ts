import { getDocs, writeBatch } from 'firebase/firestore'
import { COLLECTIONS, migrateDoc, SCHEMAS, type CollectionName } from '../schema'
import { userCollection, userDoc } from './db'
import { db } from './firebase'

/**
 * 全局备份：把所有模块的集合导出成一个 JSON，也能从 JSON 导入恢复。
 * 要备份哪些集合由各模块定义里的 `collections` 决定（再加上核心集合）。
 */
export const BACKUP_FORMAT = 'my-hub-backup'
export const BACKUP_FORMAT_VERSION = 1

type RawDoc = Record<string, unknown> & { id: string }

export interface BackupFile {
  format: typeof BACKUP_FORMAT
  formatVersion: number
  exportedAt: number
  /** 每个集合导出时的 schemaVersion，方便排查 */
  schemaVersions: Record<string, number>
  collections: Record<string, RawDoc[]>
}

export function backupCollections(moduleCollections: CollectionName[]): CollectionName[] {
  return Array.from(new Set<CollectionName>([COLLECTIONS.coreSettings, ...moduleCollections]))
}

export function buildBackup(data: Partial<Record<CollectionName, RawDoc[]>>, now = Date.now()): BackupFile {
  const schemaVersions: Record<string, number> = {}
  for (const name of Object.keys(data) as CollectionName[]) schemaVersions[name] = SCHEMAS[name].current
  return {
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_FORMAT_VERSION,
    exportedAt: now,
    schemaVersions,
    collections: data as Record<string, RawDoc[]>,
  }
}

/**
 * 校验并解析备份文件；返回已迁移到当前版本的数据。未知集合会被忽略并在 skipped 中列出。
 */
export function parseBackup(text: string, allowed: CollectionName[]) {
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    throw new Error('不是有效的 JSON 文件')
  }
  const b = json as Partial<BackupFile>
  if (b.format !== BACKUP_FORMAT || typeof b.collections !== 'object' || !b.collections) {
    throw new Error('不是 my-hub 的备份文件')
  }
  if ((b.formatVersion ?? 0) > BACKUP_FORMAT_VERSION) throw new Error('备份文件版本较新，请先更新 app')
  const data: Partial<Record<CollectionName, RawDoc[]>> = {}
  const skipped: string[] = []
  let count = 0
  for (const [name, docs] of Object.entries(b.collections)) {
    if (!allowed.includes(name as CollectionName)) {
      skipped.push(name)
      continue
    }
    if (!Array.isArray(docs)) throw new Error(`集合 ${name} 格式错误`)
    data[name as CollectionName] = docs.map((d) => {
      if (!d || typeof d.id !== 'string' || !d.id) throw new Error(`集合 ${name} 里有文档缺少 id`)
      count++
      return { ...migrateDoc(name as CollectionName, d), id: d.id } as RawDoc
    })
  }
  return { data, skipped, count }
}

export async function exportAll(uid: string, names: CollectionName[]): Promise<BackupFile> {
  const data: Partial<Record<CollectionName, RawDoc[]>> = {}
  for (const name of names) {
    const snap = await getDocs(userCollection(uid, name))
    data[name] = snap.docs.map((d) => d.data() as unknown as RawDoc)
  }
  return buildBackup(data)
}

/** 导入：同 id 的文档会被覆盖，其它现有数据保留（合并，不会删除）。 */
export async function importAll(uid: string, data: Partial<Record<CollectionName, RawDoc[]>>) {
  const writes: [CollectionName, RawDoc][] = []
  for (const [name, docs] of Object.entries(data) as [CollectionName, RawDoc[]][]) {
    for (const d of docs) writes.push([name, d])
  }
  for (let i = 0; i < writes.length; i += 400) {
    const batch = writeBatch(db)
    for (const [name, d] of writes.slice(i, i + 400)) {
      batch.set(userDoc(uid, name, d.id), d as never)
    }
    await batch.commit()
  }
  return writes.length
}
