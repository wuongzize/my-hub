import { describe, expect, it } from 'vitest'
import { COLLECTIONS } from './collections'
import { migrateDoc } from './migrations'

describe('记账记录 v1 → v2', () => {
  it('旧记录 accountId = null', () => {
    expect(migrateDoc(COLLECTIONS.financeTransactions, { schemaVersion: 1, amountCents: 100 })).toEqual({ schemaVersion: 2, amountCents: 100, accountId: null })
  })
})

describe('v1 → v2 自然绿主题', () => {
  it('类别：默认 emoji 换成图标 key，默认颜色换成大地色', () => {
    const out = migrateDoc(COLLECTIONS.financeCategories, { schemaVersion: 1, name: '餐饮', icon: '🍜', color: '#F97316' })
    expect(out).toMatchObject({ schemaVersion: 2, icon: 'food', color: '#d08a4e' })
  })
  it('类别：自己设的 emoji 和颜色保持不变', () => {
    const out = migrateDoc(COLLECTIONS.financeCategories, { schemaVersion: 1, icon: '🐱', color: '#123456' })
    expect(out).toMatchObject({ schemaVersion: 2, icon: '🐱', color: '#123456' })
  })
  it('项目：默认颜色换成大地色', () => {
    expect(migrateDoc(COLLECTIONS.todoProjects, { schemaVersion: 1, color: '#3b82f6' })).toMatchObject({ schemaVersion: 2, color: '#6f8aa6' })
  })
})
