import type { BaseDoc } from './common'

/** 股票模块（moduleId: stocks）的数据结构 */

export const STOCKS_TRADE_VERSION = 1
export const STOCKS_QUOTE_VERSION = 1
export const STOCKS_SETTINGS_VERSION = 1

/** US = 美股（USD）；MY = 马股 Bursa Malaysia（MYR） */
export type StockMarket = 'US' | 'MY'
export type TradeType = 'buy' | 'sell' | 'dividend'

/**
 * 价格（每股）用整数「万分之一」货币单位存：`priceE4`。
 * 例：USD 123.45 → 1234500；RM 0.055（马股仙股常见半仙）→ 550。
 * 金额（总额、手续费、股息）照全局约定用整数「分」。
 */

/** users/{uid}/stocks_trades/{id} —— 一笔买入 / 卖出 / 股息 */
export interface StockTrade extends BaseDoc {
  market: StockMarket
  /** 代号，大写。美股如 'AAPL'；马股用代号或简称，如 '1155' 或 'MAYBANK' */
  symbol: string
  /** 显示名称，可空字符串 */
  name: string
  type: TradeType
  /** 本地日期 'YYYY-MM-DD' */
  date: string
  /** 股数（买卖）；美股可有小数（碎股）。股息为 0 */
  quantity: number
  /** 每股成交价 ×10000（原币）。股息为 0 */
  priceE4: number
  /**
   * 原币金额（分）：买卖 = 股数 × 成交价（不含费用）；股息 = 实收股息（已扣税）。永远为正数
   */
  amountCents: number
  /** 手续费 / 税（分，原币），没有就 0 */
  feeCents: number
  note: string
}

/** users/{uid}/stocks_quotes/{market}:{symbol} —— 手动更新的现价 */
export interface StockQuote extends BaseDoc {
  market: StockMarket
  symbol: string
  /** 每股现价 ×10000（原币） */
  priceE4: number
}

/** users/{uid}/stocks_settings/default */
export interface StockSettings extends BaseDoc {
  /** 1 USD = ? RM，×10000。null = 还没有汇率 */
  usdMyrE4: number | null
  /** 'auto' = 打开页面时自动抓；'manual' = 用自己填的 */
  fxMode: 'auto' | 'manual'
  /** 汇率最后取得 / 设定的时刻（epoch ms） */
  fxAt: number | null
}

export const STOCKS_SETTINGS_DOC_ID = 'default'

export const quoteId = (market: StockMarket, symbol: string) => `${market}:${symbol}`
