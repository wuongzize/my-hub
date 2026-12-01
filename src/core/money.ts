/** 金额工具。内部一律用整数「分」(sen)，显示为 RM。 */

/** '12.5' → 1250；无效或 <= 0 返回 null */
export function parseAmount(input: string): number | null {
  const s = input.replace(/[,\s]/g, '').replace(/^RM/i, '')
  if (!/^\d*\.?\d{0,2}$/.test(s) || s === '' || s === '.') return null
  const cents = Math.round(parseFloat(s) * 100)
  return cents > 0 ? cents : null
}

export function formatRM(cents: number, opts: { sign?: boolean } = {}): string {
  const abs = Math.abs(cents) / 100
  const str = abs.toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const sign = cents < 0 ? '-' : opts.sign && cents > 0 ? '+' : ''
  return `${sign}RM ${str}`
}

/** 1250 → '12.50'（用于输入框编辑） */
export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2)
}
