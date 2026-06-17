// Small ID + helper utilities. Uses crypto.randomUUID where available (all
// modern browsers + Node 19+) with a safe fallback.

export function uid(prefix = ''): string {
  const g = globalThis as { crypto?: Crypto }
  const raw =
    g.crypto && typeof g.crypto.randomUUID === 'function'
      ? g.crypto.randomUUID()
      : 'xxxxxxxxxxxx4xxxyxxxxxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
          const r = (Math.random() * 16) | 0
          const v = c === 'x' ? r : (r & 0x3) | 0x8
          return v.toString(16)
        })
  return prefix ? `${prefix}_${raw}` : raw
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(Math.max(n, min), max)
}

// Round to a whole number — MMK is used without minor units in shops.
export function roundMoney(n: number): number {
  return Math.round(n)
}
