import { formatRM } from '../../core/money'
import type { AssetAccount, AssetCurrency, AssetKind, AssetSnapshot, SnapshotLine } from '../../schema'

/** 资产模块纯函数：换算 RM、算总资产、做每月快照、解析汇率。 */

export const KIND_LABEL: Record<AssetKind, string> = {
  bank: '银行',
  cash: '现金',
  stock: '股票',
  fund: '基金 / EPF',
  ewallet: '电子钱包',
  other: '其它',
  debt: '负债',
}
export const KINDS = Object.keys(KIND_LABEL) as AssetKind[]

/** 新增账户时的快速模板 */
export const TEMPLATES: { name: string; kind: AssetKind; currency: AssetCurrency }[] = [
  { name: '银行', kind: 'bank', currency: 'MYR' },
  { name: '现金', kind: 'cash', currency: 'MYR' },
  { name: '美股', kind: 'stock', currency: 'USD' },
  { name: 'Maybank 股票', kind: 'stock', currency: 'MYR' },
  { name: 'EPF', kind: 'fund', currency: 'MYR' },
  { name: "Touch 'n Go", kind: 'ewallet', currency: 'MYR' },
  { name: '信用卡', kind: 'debt', currency: 'MYR' },
]

/** 金额（分）用原币显示：'RM 1,234.50' / 'US$ 1,234.50' */
export function formatMoney(cents: number, currency: AssetCurrency, opts: { sign?: boolean } = {}): string {
  if (currency === 'MYR') return formatRM(cents, opts)
  return formatRM(cents, opts).replace('RM', 'US$')
}

/** 原币（分）→ RM（分）。USD 没有汇率时 null */
export function toMyr(cents: number, currency: AssetCurrency, usdMyrE4: number | null): number | null {
  if (currency === 'MYR') return cents
  if (!usdMyrE4) return null
  return Math.round((cents * usdMyrE4) / 10000)
}

/** 账户对总资产的贡献（RM 分，负债为负）；USD 没有汇率时 null */
export function accountMyr(a: Pick<AssetAccount, 'balanceCents' | 'currency' | 'kind'>, usdMyrE4: number | null): number | null {
  const v = toMyr(a.balanceCents, a.currency, usdMyrE4)
  if (v === null) return null
  return a.kind === 'debt' ? -v : v
}

export const activeAccounts = (accounts: AssetAccount[]) =>
  accounts.filter((a) => !a.archived).sort((a, b) => a.order - b.order || a.createdAt - b.createdAt)

export interface AssetTotals {
  /** 总资产（已扣负债，RM 分） */
  netCents: number
  assetsCents: number
  debtCents: number
  /** 各种类合计（RM 分，负债为正数） */
  byKind: Partial<Record<AssetKind, number>>
  /** 因为没有汇率而没算进去的 USD 账户 */
  missingFx: string[]
}

export function computeTotals(accounts: AssetAccount[], usdMyrE4: number | null): AssetTotals {
  const out: AssetTotals = { netCents: 0, assetsCents: 0, debtCents: 0, byKind: {}, missingFx: [] }
  for (const a of activeAccounts(accounts)) {
    const v = toMyr(a.balanceCents, a.currency, usdMyrE4)
    if (v === null) {
      out.missingFx.push(a.name)
      continue
    }
    out.byKind[a.kind] = (out.byKind[a.kind] ?? 0) + v
    if (a.kind === 'debt') out.debtCents += v
    else out.assetsCents += v
  }
  out.netCents = out.assetsCents - out.debtCents
  return out
}

/** 用目前所有（未归档）账户做出当月快照的内容 */
export function buildSnapshot(accounts: AssetAccount[], usdMyrE4: number | null, month: string): Omit<AssetSnapshot, 'id' | 'schemaVersion' | 'createdAt' | 'updatedAt'> {
  const lines: Record<string, SnapshotLine> = {}
  for (const a of activeAccounts(accounts)) {
    const myr = accountMyr(a, usdMyrE4)
    if (myr === null) continue
    lines[a.id] = { name: a.name, kind: a.kind, currency: a.currency, balanceCents: a.balanceCents, myrCents: myr }
  }
  const usesUsd = activeAccounts(accounts).some((a) => a.currency === 'USD')
  return {
    month,
    totalMyrCents: Object.values(lines).reduce((s, l) => s + l.myrCents, 0),
    usdMyrE4: usesUsd ? usdMyrE4 : null,
    lines,
  }
}

/** 快照内容是否和已存的相同（避免每次打开页面都重写） */
export function sameSnapshot(a: Pick<AssetSnapshot, 'totalMyrCents' | 'lines'>, b: Pick<AssetSnapshot, 'totalMyrCents' | 'lines'> | null): boolean {
  if (!b || a.totalMyrCents !== b.totalMyrCents) return false
  const ka = Object.keys(a.lines)
  if (ka.length !== Object.keys(b.lines).length) return false
  return ka.every((k) => {
    const x = a.lines[k]
    const y = b.lines[k]
    return !!y && x.balanceCents === y.balanceCents && x.myrCents === y.myrCents && x.name === y.name
  })
}

/** 与上个月比较：找当月之前最近的一份快照 */
export function changeVsPrevious(snapshots: AssetSnapshot[], month: string, currentCents: number): { diff: number; pct: number | null; month: string } | null {
  const prev = snapshots.filter((s) => s.month < month).sort((a, b) => b.month.localeCompare(a.month))[0]
  if (!prev) return null
  const diff = currentCents - prev.totalMyrCents
  return { diff, pct: prev.totalMyrCents > 0 ? diff / prev.totalMyrCents : null, month: prev.month }
}

/** 趋势图数据：最近 n 个月（只含有快照的月份），按时间排序 */
export function trendData(snapshots: AssetSnapshot[], n = 12) {
  return [...snapshots]
    .sort((a, b) => a.month.localeCompare(b.month))
    .slice(-n)
    .map((s) => ({ month: s.month, label: `${Number(s.month.slice(5))}月`, total: s.totalMyrCents / 100 }))
}

// ---------- 汇率 ----------

/** 自动汇率多久更新一次 */
export const FX_MAX_AGE_MS = 6 * 60 * 60 * 1000

/** 免费、支持浏览器直接调用（CORS）的汇率 API，按顺序尝试 */
export const FX_URLS = ['https://api.frankfurter.app/latest?from=USD&to=MYR', 'https://open.er-api.com/v6/latest/USD']

/** 解析汇率 API 的回应 → USD→MYR ×10000 */
export function parseFxResponse(json: unknown): number | null {
  const r = (json as { rates?: Record<string, unknown> } | null)?.rates?.MYR
  if (typeof r !== 'number' || !(r > 0) || r > 100) return null
  return Math.round(r * 10000)
}

/** '4.4123' → 44123；无效返回 null */
export function parseRate(input: string): number | null {
  const s = input.trim()
  if (!/^\d*\.?\d{0,4}$/.test(s) || s === '' || s === '.') return null
  const v = Math.round(parseFloat(s) * 10000)
  return v > 0 && v < 1000000 ? v : null
}

export const formatRate = (e4: number) => (e4 / 10000).toFixed(4)

export function needsFxRefresh(s: { fxMode: 'auto' | 'manual'; fxAt: number | null } | null, now = Date.now()): boolean {
  if (s?.fxMode === 'manual') return false
  return !s?.fxAt || now - s.fxAt > FX_MAX_AGE_MS
}

/** 「3 天前」之类的相对时间 */
export function ago(at: number, now = Date.now()): string {
  const m = Math.floor((now - at) / 60000)
  if (m < 1) return '刚刚'
  if (m < 60) return `${m} 分钟前`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} 小时前`
  const d = Math.floor(h / 24)
  if (d < 60) return `${d} 天前`
  return `${Math.floor(d / 30)} 个月前`
}

/** 余额输入：允许 0；最多 2 位小数；无效返回 null */
export function parseBalance(input: string): number | null {
  const s = input.replace(/[,\s]/g, '').replace(/^(US\$|\$|RM)/i, '')
  if (!/^\d*\.?\d{0,2}$/.test(s) || s === '' || s === '.') return null
  return Math.round(parseFloat(s) * 100)
}
