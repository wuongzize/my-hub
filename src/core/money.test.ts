import { describe, expect, it } from 'vitest'
import { centsToInput, formatRM, parseAmount } from './money'

describe('money', () => {
  it('parses amounts into cents', () => {
    expect(parseAmount('12.5')).toBe(1250)
    expect(parseAmount('0.1')).toBe(10)
    expect(parseAmount('1,234.56')).toBe(123456)
    expect(parseAmount('RM 8')).toBe(800)
    expect(parseAmount('.5')).toBe(50)
  })
  it('rejects invalid amounts', () => {
    for (const s of ['', '.', 'abc', '1.234', '-5', '0', '0.00']) expect(parseAmount(s)).toBeNull()
  })
  it('formats RM', () => {
    expect(formatRM(1250)).toBe('RM 12.50')
    expect(formatRM(123456)).toBe('RM 1,234.56')
    expect(formatRM(-500)).toBe('-RM 5.00')
    expect(formatRM(500, { sign: true })).toBe('+RM 5.00')
    expect(centsToInput(1250)).toBe('12.50')
  })
})
