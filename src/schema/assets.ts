import type { BaseDoc } from './common'

/** 资产模块（moduleId: assets）的数据结构：只记各账户「现在有多少」，不记每笔交易 */

export const ASSETS_ACCOUNT_VERSION = 1
export const ASSETS_SNAPSHOT_VERSION = 1
export const ASSETS_SETTINGS_VERSION = 1

/** 账户种类（决定图标）；debt = 负债（信用卡、贷款），算总资产时扣掉 */
export type AssetKind = 'bank' | 'cash' | 'stock' | 'fund' | 'ewallet' | 'other' | 'debt'
export type AssetCurrency = 'MYR' | 'USD'

/** users/{uid}/assets_accounts/{id} */
export interface AssetAccount extends BaseDoc {
  name: string
  kind: AssetKind
  currency: AssetCurrency
  /** 目前余额 / 总值（分，原币）。负债也存正数 */
  balanceCents: number
  /** 余额最后更新的时刻（epoch ms） */
  balanceAt: number
  note: string
  order: number
  /** 归档 = 不再算入总资产、不显示（旧的每月快照保留） */
  archived: boolean
}

/** 快照里一个账户的值 */
export interface SnapshotLine {
  name: string
  kind: AssetKind
  currency: AssetCurrency
  balanceCents: number
  /** 换成 RM（分）；负债为负数 */
  myrCents: number
}

/**
 * users/{uid}/assets_snapshots/{YYYY-MM} —— 每月一份，记该月最后一次更新时的总资产。
 * 更新任何余额时自动覆盖当月的快照，用来画每月趋势。
 */
export interface AssetSnapshot extends BaseDoc {
  /** 'YYYY-MM'，与文档 id 相同 */
  month: string
  /** 总资产（RM 分，已扣负债） */
  totalMyrCents: number
  /** 当时用的汇率：1 USD = ? RM ×10000；没有 USD 账户时可为 null */
  usdMyrE4: number | null
  /** key = accountId */
  lines: Record<string, SnapshotLine>
}

/** users/{uid}/assets_settings/default */
export interface AssetSettings extends BaseDoc {
  /** 1 USD = ? RM，×10000。null = 还没有汇率 */
  usdMyrE4: number | null
  /** 'auto' = 打开页面时自动抓（最多每 6 小时）；'manual' = 用自己填的 */
  fxMode: 'auto' | 'manual'
  /** 汇率取得 / 设定的时刻（epoch ms） */
  fxAt: number | null
}

export const ASSETS_SETTINGS_DOC_ID = 'default'
