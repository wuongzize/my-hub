import { describe, expect, it } from 'vitest'
import { toCsv } from './csv'

describe('toCsv', () => {
  it('adds BOM and escapes', () => {
    expect(toCsv([['a', 'b,c'], [1, 'say "hi"']])).toBe('﻿a,"b,c"\r\n1,"say ""hi"""')
  })
})
