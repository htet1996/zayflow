import { describe, it, expect } from 'vitest'
import { formatMoney, formatNumber, parseMoney, toBurmeseDigits } from './money'

describe('money formatting', () => {
  it('groups thousands without decimals', () => {
    expect(formatNumber(1234567)).toBe('1,234,567')
    expect(formatNumber(0)).toBe('0')
  })

  it('formats money with symbol', () => {
    expect(formatMoney(2500, { symbol: 'Ks' })).toBe('2,500 Ks')
    expect(formatMoney(-2500, { symbol: 'Ks' })).toBe('-2,500 Ks')
  })

  it('forces a + sign when signed', () => {
    expect(formatMoney(100, { symbol: 'Ks', signed: true })).toBe('+100 Ks')
  })

  it('converts to Burmese digits', () => {
    expect(toBurmeseDigits(12345)).toBe('၁၂၃၄၅')
    expect(formatMoney(1500, { symbol: 'Ks', burmeseDigits: true })).toBe('၁,၅၀၀ Ks')
  })

  it('parses messy money input', () => {
    expect(parseMoney('1,234')).toBe(1234)
    expect(parseMoney('  2 500 ')).toBe(2500)
    expect(parseMoney('၃,၀၀၀')).toBe(3000)
    expect(parseMoney('')).toBe(0)
    expect(parseMoney('abc')).toBe(0)
  })
})
