import { describe, expect, it } from 'vitest'
import { COLLECTIONS, migrateDoc, SCHEMAS, SchemaTooNewError } from '../schema'
import { backupCollections, buildBackup, parseBackup } from './backup'

const C = COLLECTIONS

describe('backup', () => {
  const tx = { id: 't1', schemaVersion: 2, type: 'expense', amountCents: 100, categoryId: 'c', date: '2026-12-01', note: '', accountId: null, createdAt: 1, updatedAt: 1 }

  it('always includes core collections, deduped', () => {
    expect(backupCollections([C.todoTasks, C.todoTasks])).toEqual([C.coreSettings, C.todoTasks])
  })

  it('round-trips through JSON', () => {
    const file = buildBackup({ [C.financeTransactions]: [tx] }, 123)
    expect(file.schemaVersions[C.financeTransactions]).toBe(2)
    const { data, count, skipped } = parseBackup(JSON.stringify(file), [C.financeTransactions])
    expect(count).toBe(1)
    expect(skipped).toEqual([])
    expect(data[C.financeTransactions]).toEqual([tx])
  })

  it('skips unknown collections', () => {
    const file = buildBackup({ [C.financeTransactions]: [tx] })
    const { skipped, count } = parseBackup(JSON.stringify(file), [C.todoTasks])
    expect(skipped).toEqual([C.financeTransactions])
    expect(count).toBe(0)
  })

  it('rejects invalid files', () => {
    expect(() => parseBackup('nope', [])).toThrow('不是有效的 JSON')
    expect(() => parseBackup('{"a":1}', [])).toThrow('不是 my-hub 的备份文件')
    const bad = buildBackup({ [C.todoTasks]: [{ title: 'x' } as never] })
    expect(() => parseBackup(JSON.stringify(bad), [C.todoTasks])).toThrow('缺少 id')
  })
})

describe('migrations', () => {
  it('treats missing schemaVersion as v1', () => {
    expect(migrateDoc(C.todoTasks, { title: 'x' })).toEqual({ title: 'x', schemaVersion: 1 })
  })
  it('refuses documents from a newer app version', () => {
    expect(() => migrateDoc(C.todoTasks, { schemaVersion: 999 })).toThrow(SchemaTooNewError)
  })
  it('runs migration steps in order', () => {
    const schema = SCHEMAS[C.todoProjects]
    const saved = { ...schema }
    schema.current = 3
    schema.migrations = { 1: (d) => ({ ...d, a: 1 }), 2: (d) => ({ ...d, b: (d.a as number) + 1 }) }
    try {
      expect(migrateDoc(C.todoProjects, { schemaVersion: 1 })).toEqual({ schemaVersion: 3, a: 1, b: 2 })
    } finally {
      Object.assign(schema, saved)
    }
  })
  it('every collection has a schema entry', () => {
    for (const name of Object.values(C)) expect(SCHEMAS[name].current).toBeGreaterThanOrEqual(1)
  })
})
