import { describe, expect, it } from 'vitest'
import type { StockQuote, StockTrade } from '../../schema'
import {
  avgCostE4,
  computeHoldings,
  formatMoney,
  formatPrice,
  parseCentsAllowZero,
  parseFxResponse,
  parsePrice,
  parseQuantity,
  summarizePortfolio,
  toMyr,
  tradeAmountCents,
  valueHolding,
} from './logic'

let seq = 0
function tr(p: Partial<StockTrade> & Pick<StockTrade, 'type'>): StockTrade {
  seq++
  const quantity = p.quantity ?? 0
  const priceE4 = p.priceE4 ?? 0
  return {
    id: 't' + seq, schemaVersion: 1, createdAt: seq, updatedAt: seq,
    market: 'US', symbol: 'AAPL', name: '', date: '2026-01-01', quantity, priceE4,
    amountCents: p.amountCents ?? tradeAmountCents(quantity, priceE4), feeCents: 0, note: '',
    ...p,
  }
}
const quote = (id: string, priceE4: number) => ({ id, priceE4 }) as StockQuote

describe('输入解析', () => {
  it('价格最多 4 位小数（马股半仙）', () => {
    expect(parsePrice('123.45')).toBe(1234500)
    expect(parsePrice('0.055')).toBe(550)
    expect(parsePrice('US$ 1,000')).toBe(10000000)
    expect(parsePrice('1.23456')).toBeNull()
    expect(parsePrice('0')).toBeNull()
    expect(parsePrice('abc')).toBeNull()
  })
  it('股数可有碎股', () => {
    expect(parseQuantity('100')).toBe(100)
    expect(parseQuantity('0.5')).toBe(0.5)
    expect(parseQuantity('0')).toBeNull()
    expect(parseQuantity('-1')).toBeNull()
  })
  it('手续费可为空或 0', () => {
    expect(parseCentsAllowZero('')).toBe(0)
    expect(parseCentsAllowZero('1.5')).toBe(150)
    expect(parseCentsAllowZero('x')).toBeNull()
  })
  it('金额 = 股数 × 价格', () => {
    expect(tradeAmountCents(100, 98700)).toBe(98700) // 100 股 × RM 9.87
    expect(tradeAmountCents(0.5, 2000000)).toBe(10000) // 0.5 股 × US$200
  })
})

describe('显示', () => {
  it('金额和价格', () => {
    expect(formatMoney(123450, 'US')).toBe('US$ 1,234.50')
    expect(formatMoney(-500, 'MY')).toBe('-RM 5.00')
    expect(formatMoney(500, 'MYR', { sign: true })).toBe('+RM 5.00')
    expect(formatPrice(550, 'MY')).toBe('RM 0.055')
    expect(formatPrice(1234500, 'US')).toBe('US$ 123.45')
  })
})

describe('持仓（平均成本法）', () => {
  it('买入两次 → 平均成本含手续费', () => {
    const [h] = computeHoldings([
      tr({ type: 'buy', quantity: 10, priceE4: 1000000, feeCents: 100, date: '2026-01-01' }), // 10 × $100 + $1
      tr({ type: 'buy', quantity: 10, priceE4: 2000000, feeCents: 100, date: '2026-02-01' }), // 10 × $200 + $1
    ])
    expect(h.quantity).toBe(20)
    expect(h.costCents).toBe(300200)
    expect(avgCostE4(h)).toBe(1501000) // $150.10
  })

  it('卖出一半 → 已实现盈亏，剩下的成本不变平均价', () => {
    const [h] = computeHoldings([
      tr({ type: 'buy', quantity: 20, priceE4: 1000000, date: '2026-01-01' }), // 成本 $2000
      tr({ type: 'sell', quantity: 5, priceE4: 1500000, feeCents: 200, date: '2026-03-01' }), // 收 $750 - $2
    ])
    expect(h.quantity).toBe(15)
    expect(h.costCents).toBe(150000)
    expect(h.realizedCents).toBe(75000 - 200 - 50000)
  })

  it('按日期计算，不按输入顺序', () => {
    const [h] = computeHoldings([
      tr({ type: 'sell', quantity: 10, priceE4: 1200000, date: '2026-05-01' }),
      tr({ type: 'buy', quantity: 10, priceE4: 1000000, date: '2026-01-01' }),
    ])
    expect(h.quantity).toBe(0)
    expect(h.costCents).toBe(0)
    expect(h.realizedCents).toBe(20000)
  })

  it('股息另计，不影响成本', () => {
    const [h] = computeHoldings([
      tr({ market: 'MY', symbol: 'MAYBANK', type: 'buy', quantity: 100, priceE4: 98700 }),
      tr({ market: 'MY', symbol: 'MAYBANK', type: 'dividend', amountCents: 2800 }),
    ])
    expect(h.costCents).toBe(98700)
    expect(h.dividendCents).toBe(2800)
  })

  it('不同市场同代号分开', () => {
    expect(computeHoldings([tr({ type: 'buy', quantity: 1, priceE4: 10000 }), tr({ type: 'buy', market: 'MY', quantity: 1, priceE4: 10000 })])).toHaveLength(2)
  })
})

describe('估值与汇总', () => {
  const trades = [
    tr({ market: 'US', symbol: 'AAPL', type: 'buy', quantity: 10, priceE4: 1000000 }), // US$1000
    tr({ market: 'MY', symbol: 'MAYBANK', type: 'buy', quantity: 1000, priceE4: 9000 }), // RM 900
    tr({ market: 'MY', symbol: 'MAYBANK', type: 'dividend', amountCents: 5000 }),
    tr({ market: 'MY', symbol: 'TM', type: 'buy', quantity: 100, priceE4: 6000 }), // RM 60，没有现价
  ]
  const holdings = computeHoldings(trades)
  const quotes = [quote('US:AAPL', 1200000), quote('MY:MAYBANK', 10000)]

  it('单只股票浮动盈亏', () => {
    const v = valueHolding(holdings[0], quotes[0])
    expect(v.valueCents).toBe(120000)
    expect(v.unrealizedCents).toBe(20000)
    expect(v.unrealizedPct).toBeCloseTo(0.2)
  })

  it('汇总并换成 RM', () => {
    const s = summarizePortfolio(holdings, quotes, 44000) // 1 USD = 4.4 RM
    expect(s.US).toMatchObject({ costCents: 100000, valueCents: 120000, unrealizedCents: 20000 })
    expect(s.MY).toMatchObject({ costCents: 96000, valueCents: 106000, unrealizedCents: 10000, dividendCents: 5000, missingPrice: ['TM'] })
    expect(s.myr).toMatchObject({ costCents: 440000 + 96000, valueCents: 528000 + 106000, unrealizedCents: 88000 + 10000, dividendCents: 5000 })
  })

  it('有美股但没有汇率 → 不给 RM 总额', () => {
    expect(summarizePortfolio(holdings, quotes, null).myr).toBeNull()
    expect(toMyr(100, 'US', null)).toBeNull()
    expect(toMyr(100, 'MY', null)).toBe(100)
  })
})

describe('汇率 API', () => {
  it('解析 frankfurter / open.er-api', () => {
    expect(parseFxResponse({ amount: 1, base: 'USD', rates: { MYR: 4.4123 } })).toBe(44123)
    expect(parseFxResponse({ result: 'success', rates: { USD: 1, MYR: 4.41 } })).toBe(44100)
    expect(parseFxResponse({ rates: {} })).toBeNull()
    expect(parseFxResponse(null)).toBeNull()
  })
})
