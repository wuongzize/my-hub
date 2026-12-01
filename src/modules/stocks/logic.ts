import type { StockMarket, StockQuote, StockTrade } from '../../schema'
import { quoteId } from '../../schema'

/** 股票模块的纯函数：解析输入、算持仓 / 成本 / 盈亏、换算 RM。 */

export const CURRENCY: Record<StockMarket, 'USD' | 'MYR'> = { US: 'USD', MY: 'MYR' }
export const MARKET_LABEL: Record<StockMarket, string> = { US: '美股', MY: '马股' }
const PREFIX: Record<StockMarket, string> = { US: 'US$', MY: 'RM' }

// ---------- 输入解析 ----------

/** '123.45' → 1234500（×10000）。最多 4 位小数；无效或 <= 0 返回 null */
export function parsePrice(input: string): number | null {
  const s = input.replace(/[,\s]/g, '').replace(/^(US\$|\$|RM)/i, '')
  if (!/^\d*\.?\d{0,4}$/.test(s) || s === '' || s === '.') return null
  const v = Math.round(parseFloat(s) * 10000)
  return v > 0 ? v : null
}

/** 股数：最多 6 位小数（美股碎股）；无效或 <= 0 返回 null */
export function parseQuantity(input: string): number | null {
  const s = input.replace(/[,\s]/g, '')
  if (!/^\d*\.?\d{0,6}$/.test(s) || s === '' || s === '.') return null
  const v = roundQty(parseFloat(s))
  return v > 0 ? v : null
}

/** 金额（可为 0，例如没有手续费）：'' → 0；无效返回 null */
export function parseCentsAllowZero(input: string): number | null {
  const s = input.replace(/[,\s]/g, '').replace(/^(US\$|\$|RM)/i, '')
  if (s === '') return 0
  if (!/^\d*\.?\d{0,2}$/.test(s) || s === '.') return null
  return Math.round(parseFloat(s) * 100)
}

export const normalizeSymbol = (s: string) => s.trim().toUpperCase().replace(/\s+/g, '')

const roundQty = (q: number) => Math.round(q * 1e6) / 1e6

/** 股数 × 每股价 → 金额（分） */
export const tradeAmountCents = (quantity: number, priceE4: number) => Math.round((quantity * priceE4) / 100)

// ---------- 显示 ----------

function num(v: number, min: number, max: number) {
  return v.toLocaleString('en-MY', { minimumFractionDigits: min, maximumFractionDigits: max })
}

/** 金额（分）→ 'US$ 1,234.50' / 'RM 12.00' */
export function formatMoney(cents: number, market: StockMarket | 'MYR', opts: { sign?: boolean } = {}): string {
  const prefix = market === 'MYR' ? 'RM' : PREFIX[market]
  const sign = cents < 0 ? '-' : opts.sign && cents > 0 ? '+' : ''
  return `${sign}${prefix} ${num(Math.abs(cents) / 100, 2, 2)}`
}

/** 每股价 → 'US$ 123.45' / 'RM 0.055'（至少 2 位、最多 4 位小数） */
export function formatPrice(priceE4: number, market: StockMarket): string {
  return `${PREFIX[market]} ${num(priceE4 / 10000, 2, 4)}`
}

export function priceToInput(priceE4: number): string {
  return String(priceE4 / 10000)
}

export function formatQty(q: number): string {
  return num(q, 0, 6)
}

export function formatPct(ratio: number | null): string {
  if (ratio === null || !isFinite(ratio)) return '—'
  return `${ratio > 0 ? '+' : ''}${(ratio * 100).toFixed(2)}%`
}

// ---------- 持仓计算（平均成本法） ----------

export interface Holding {
  /** 'US:AAPL'，与 quote 文档 id 相同 */
  key: string
  market: StockMarket
  symbol: string
  name: string
  /** 目前持有股数（全卖光 = 0） */
  quantity: number
  /** 目前持股的总成本（分，含买入手续费） */
  costCents: number
  /** 已实现盈亏（分，卖出所得 - 卖出手续费 - 卖出部分的平均成本） */
  realizedCents: number
  /** 累计实收股息（分） */
  dividendCents: number
  tradeCount: number
}

/** 按日期、建立时间排序（旧 → 新） */
export function sortTradesAsc(trades: StockTrade[]): StockTrade[] {
  return [...trades].sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt)
}

export function sortTradesDesc(trades: StockTrade[]): StockTrade[] {
  return sortTradesAsc(trades).reverse()
}

/**
 * 用平均成本法从交易记录算出每只股票的持仓。
 * 卖出：按当时平均成本扣掉成本，差额算已实现盈亏。卖超过持有量时，超出的部分成本当 0。
 */
export function computeHoldings(trades: StockTrade[]): Holding[] {
  const map = new Map<string, Holding>()
  for (const t of sortTradesAsc(trades)) {
    const key = quoteId(t.market, t.symbol)
    let h = map.get(key)
    if (!h) {
      h = { key, market: t.market, symbol: t.symbol, name: t.name, quantity: 0, costCents: 0, realizedCents: 0, dividendCents: 0, tradeCount: 0 }
      map.set(key, h)
    }
    if (t.name) h.name = t.name
    h.tradeCount++
    if (t.type === 'buy') {
      h.quantity = roundQty(h.quantity + t.quantity)
      h.costCents += t.amountCents + t.feeCents
    } else if (t.type === 'sell') {
      const sold = Math.min(t.quantity, Math.max(h.quantity, 0))
      const costOut = h.quantity > 0 ? Math.round((h.costCents * sold) / h.quantity) : 0
      h.realizedCents += t.amountCents - t.feeCents - costOut
      h.costCents -= costOut
      h.quantity = roundQty(h.quantity - t.quantity)
      if (h.quantity <= 0) h.costCents = 0
    } else {
      h.dividendCents += t.amountCents - t.feeCents
    }
  }
  return [...map.values()]
}

/** 平均成本（每股，×10000） */
export function avgCostE4(h: Holding): number | null {
  return h.quantity > 0 ? Math.round((h.costCents * 100) / h.quantity) : null
}

export interface Valuation {
  priceE4: number | null
  /** 市值（分）；没有现价时 null */
  valueCents: number | null
  unrealizedCents: number | null
  unrealizedPct: number | null
}

export function valueHolding(h: Holding, quote: StockQuote | undefined): Valuation {
  if (!quote || h.quantity <= 0) return { priceE4: quote?.priceE4 ?? null, valueCents: null, unrealizedCents: null, unrealizedPct: null }
  const valueCents = tradeAmountCents(h.quantity, quote.priceE4)
  const unrealizedCents = valueCents - h.costCents
  return { priceE4: quote.priceE4, valueCents, unrealizedCents, unrealizedPct: h.costCents > 0 ? unrealizedCents / h.costCents : null }
}

/** 原币（分）→ RM（分）。美股没有汇率时 null */
export function toMyr(cents: number, market: StockMarket, usdMyrE4: number | null): number | null {
  if (market === 'MY') return cents
  if (!usdMyrE4) return null
  return Math.round((cents * usdMyrE4) / 10000)
}

export interface MarketTotals {
  costCents: number
  /** 没有现价的股票用成本代替 */
  valueCents: number
  unrealizedCents: number
  realizedCents: number
  dividendCents: number
  /** 还没填现价的持仓 */
  missingPrice: string[]
  openCount: number
}

export interface PortfolioSummary {
  US: MarketTotals
  MY: MarketTotals
  /** 全部换成 RM；有美股但没有汇率时 null */
  myr: Omit<MarketTotals, 'missingPrice' | 'openCount'> | null
}

const emptyTotals = (): MarketTotals => ({ costCents: 0, valueCents: 0, unrealizedCents: 0, realizedCents: 0, dividendCents: 0, missingPrice: [], openCount: 0 })

export function summarizePortfolio(holdings: Holding[], quotes: StockQuote[], usdMyrE4: number | null): PortfolioSummary {
  const qmap = new Map(quotes.map((q) => [q.id, q]))
  const out: PortfolioSummary = { US: emptyTotals(), MY: emptyTotals(), myr: null }
  for (const h of holdings) {
    const t = out[h.market]
    t.realizedCents += h.realizedCents
    t.dividendCents += h.dividendCents
    if (h.quantity <= 0) continue
    t.openCount++
    t.costCents += h.costCents
    const v = valueHolding(h, qmap.get(h.key))
    if (v.valueCents === null) {
      t.missingPrice.push(h.symbol)
      t.valueCents += h.costCents
    } else {
      t.valueCents += v.valueCents
      t.unrealizedCents += v.unrealizedCents!
    }
  }
  const hasUs = holdings.some((h) => h.market === 'US')
  if (!hasUs || usdMyrE4) {
    const conv = (k: keyof Omit<MarketTotals, 'missingPrice' | 'openCount'>) =>
      out.MY[k] + (toMyr(out.US[k], 'US', usdMyrE4) ?? 0)
    out.myr = {
      costCents: conv('costCents'),
      valueCents: conv('valueCents'),
      unrealizedCents: conv('unrealizedCents'),
      realizedCents: conv('realizedCents'),
      dividendCents: conv('dividendCents'),
    }
  }
  return out
}

/** 持仓排序：有持股的在前，按市值（RM）大到小；已清仓的在后 */
export function sortHoldings(holdings: Holding[], quotes: StockQuote[], usdMyrE4: number | null): Holding[] {
  const qmap = new Map(quotes.map((q) => [q.id, q]))
  const weight = (h: Holding) => {
    const v = valueHolding(h, qmap.get(h.key)).valueCents ?? h.costCents
    return toMyr(v, h.market, usdMyrE4) ?? v * 4
  }
  return [...holdings].sort((a, b) => {
    const ao = a.quantity > 0 ? 1 : 0
    const bo = b.quantity > 0 ? 1 : 0
    return bo - ao || weight(b) - weight(a) || a.symbol.localeCompare(b.symbol)
  })
}

// ---------- 汇率 ----------

/** 汇率多久自动更新一次 */
export const FX_MAX_AGE_MS = 6 * 60 * 60 * 1000

/** 解析免费汇率 API 的回应（frankfurter / open.er-api 格式）→ USD→MYR ×10000 */
export function parseFxResponse(json: unknown): number | null {
  const rates = (json as { rates?: Record<string, unknown> } | null)?.rates
  const r = rates?.MYR
  if (typeof r !== 'number' || !(r > 0) || r > 100) return null
  return Math.round(r * 10000)
}

export function formatRate(usdMyrE4: number): string {
  return (usdMyrE4 / 10000).toFixed(4)
}
