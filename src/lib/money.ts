// Currency + number formatting. Defaults suit Myanmar Kyat (MMK), which is used
// without minor units in everyday shop transactions.

const BURMESE_DIGITS = ['၀', '၁', '၂', '၃', '၄', '၅', '၆', '၇', '၈', '၉']

export function toBurmeseDigits(input: string | number): string {
  return String(input).replace(/[0-9]/g, (d) => BURMESE_DIGITS[Number(d)])
}

// Group thousands. Negative values are handled. No decimals for MMK.
export function formatNumber(n: number, opts?: { decimals?: number }): string {
  const decimals = opts?.decimals ?? 0
  const fixed = Number.isFinite(n) ? n : 0
  return fixed.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

export interface MoneyOpts {
  symbol?: string // e.g. 'Ks'
  burmeseDigits?: boolean
  decimals?: number
  signed?: boolean // force a leading + for positive values
}

export function formatMoney(amount: number, opts: MoneyOpts = {}): string {
  const { symbol = 'Ks', burmeseDigits = false, decimals = 0, signed = false } = opts
  const abs = Math.abs(amount)
  let num = formatNumber(abs, { decimals })
  if (burmeseDigits) num = toBurmeseDigits(num)
  const sign = amount < 0 ? '-' : signed ? '+' : ''
  return `${sign}${num} ${symbol}`.trim()
}

// Parse user-typed money input that may contain commas, spaces, or Burmese
// digits. Returns 0 for empty / invalid input.
export function parseMoney(input: string): number {
  if (!input) return 0
  let s = input.trim()
  // Burmese digits -> ASCII
  s = s.replace(/[၀-၉]/g, (d) => String('၀၁၂၃၄၅၆၇၈၉'.indexOf(d)))
  s = s.replace(/[, ]+/g, '')
  const n = Number(s)
  return Number.isFinite(n) ? n : 0
}
