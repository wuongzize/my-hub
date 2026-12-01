import { describe, expect, it } from 'vitest'
import type { AssetAccount, AssetSnapshot } from '../../schema'
import {
  ago,
  buildSnapshot,
  changeVsPrevious,
  computeTotals,
  formatMoney,
  needsFxRefresh,
  parseBalance,
  parseFxResponse,
  parseRate,
  sameSnapshot,
  toMyr,
  trendData,
} from './logic'

let seq = 0
function acc(p: Partial<AssetAccount>): AssetAccount {
  seq++
  return {
    id: 'a' + seq, schemaVersion: 1, createdAt: seq, updatedAt: seq,
    name: '账户' + seq, kind: 'bank', currency: 'MYR', balanceCents: 0, balanceAt: 0, note: '', order: seq, archived: false,
    ...p,
  }
}
const snap = (month: string, totalMyrCents: number) => ({ id: month, month, totalMyrCents, lines: {}, usdMyrE4: null }) as unknown as AssetSnapshot

describe('换算与显示', () => {
  it('USD 按汇率换 RM', () => {
    expect(toMyr(10000, 'USD', 44000)).toBe(44000) // US$100 × 4.4
    expect(toMyr(10000, 'USD', null)).toBeNull()
    expect(toMyr(10000, 'MYR', null)).toBe(10000)
  })
  it('显示原币', () => {
    expect(formatMoney(123450, 'USD')).toBe('US$ 1,234.50')
    expect(formatMoney(-500, 'MYR')).toBe('-RM 5.00')
  })
})

describe('总资产', () => {
  const accounts = [
    acc({ name: '银行', balanceCents: 500000 }),
    acc({ name: '美股', kind: 'stock', currency: 'USD', balanceCents: 100000 }),
    acc({ name: 'Maybank 股票', kind: 'stock', balanceCents: 300000 }),
    acc({ name: '信用卡', kind: 'debt', balanceCents: 20000 }),
    acc({ name: '旧户口', balanceCents: 999999, archived: true }),
  ]
  it('扣负债、不算归档、USD 换 RM', () => {
    const t = computeTotals(accounts, 44000)
    expect(t.assetsCents).toBe(500000 + 440000 + 300000)
    expect(t.debtCents).toBe(20000)
    expect(t.netCents).toBe(1240000 - 20000)
    expect(t.byKind.stock).toBe(740000)
    expect(t.missingFx).toEqual([])
  })
  it('没有汇率时先不算 USD 账户，并列出来', () => {
    const t = computeTotals(accounts, null)
    expect(t.netCents).toBe(800000 - 20000)
    expect(t.missingFx).toEqual(['美股'])
  })
  it('快照：负债为负，总额等于净资产', () => {
    const s = buildSnapshot(accounts, 44000, '2026-12')
    expect(s.totalMyrCents).toBe(1220000)
    expect(Object.keys(s.lines)).toHaveLength(4)
    expect(Object.values(s.lines).find((l) => l.kind === 'debt')?.myrCents).toBe(-20000)
    expect(s.usdMyrE4).toBe(44000)
    expect(sameSnapshot(s, { ...s })).toBe(true)
    expect(sameSnapshot(s, { ...s, totalMyrCents: 1 })).toBe(false)
    expect(sameSnapshot(s, null)).toBe(false)
  })
})

describe('每月变化', () => {
  const snaps = [snap('2026-09', 100000), snap('2026-11', 200000), snap('2026-12', 250000)]
  it('跟当月之前最近的一份比较', () => {
    expect(changeVsPrevious(snaps, '2026-12', 230000)).toEqual({ diff: 30000, pct: 0.15, month: '2026-11' })
    expect(changeVsPrevious(snaps, '2026-09', 1)).toBeNull()
  })
  it('趋势按月份排序', () => {
    expect(trendData([snaps[2], snaps[0]]).map((d) => d.label)).toEqual(['9月', '12月'])
  })
})

describe('汇率', () => {
  it('解析 API 回应', () => {
    expect(parseFxResponse({ amount: 1, base: 'USD', rates: { MYR: 4.4123 } })).toBe(44123)
    expect(parseFxResponse({ result: 'success', rates: { USD: 1, MYR: 4.41 } })).toBe(44100)
    expect(parseFxResponse({ rates: {} })).toBeNull()
    expect(parseFxResponse(null)).toBeNull()
  })
  it('手动输入', () => {
    expect(parseRate('4.4')).toBe(44000)
    expect(parseRate('0')).toBeNull()
    expect(parseRate('abc')).toBeNull()
  })
  it('自动模式超过 6 小时才重抓；手动模式不抓', () => {
    const now = 1_000_000_000_000
    expect(needsFxRefresh(null, now)).toBe(true)
    expect(needsFxRefresh({ fxMode: 'auto', fxAt: now - 60_000 }, now)).toBe(false)
    expect(needsFxRefresh({ fxMode: 'auto', fxAt: now - 7 * 3600_000 }, now)).toBe(true)
    expect(needsFxRefresh({ fxMode: 'manual', fxAt: null }, now)).toBe(false)
  })
  it('相对时间', () => {
    expect(ago(0, 30_000)).toBe('刚刚')
    expect(ago(0, 3 * 86400_000)).toBe('3 天前')
  })
})

describe('余额输入', () => {
  it('允许 0 和千分位', () => {
    expect(parseBalance('0')).toBe(0)
    expect(parseBalance('12,345.6')).toBe(1234560)
    expect(parseBalance('US$ 10')).toBe(1000)
    expect(parseBalance('')).toBeNull()
    expect(parseBalance('1.234')).toBeNull()
  })
})
