// i18n + formatting hooks. `t()` resolves a dotted key against the current
// language with a Burmese fallback; `useMoney()` formats with the business
// currency symbol and digit preference.
import { useCallback } from 'react'
import { STRINGS } from './strings'
import { useUIStore } from '@/store/uiStore'
import { formatMoney } from '@/lib/money'
import type { Language } from '@/lib/types'

function resolve(lang: Language, key: string): string {
  const parts = key.split('.')
  let node: unknown = STRINGS[lang]
  for (const p of parts) {
    if (node && typeof node === 'object' && p in (node as Record<string, unknown>)) {
      node = (node as Record<string, unknown>)[p]
    } else {
      node = undefined
      break
    }
  }
  if (typeof node === 'string') return node
  // fall back to Burmese, then the key itself
  if (lang !== 'my') return resolve('my', key)
  return key
}

export function useI18n() {
  const lang = useUIStore((s) => s.lang)
  const setLang = useUIStore((s) => s.setLang)

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>): string => {
      let str = resolve(lang, key)
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v))
        }
      }
      return str
    },
    [lang],
  )

  return { t, lang, setLang }
}

export function useMoney() {
  const symbol = useUIStore((s) => s.currencySymbol)
  const burmeseDigits = useUIStore((s) => s.burmeseDigits)
  return useCallback(
    (amount: number, opts?: { signed?: boolean }) =>
      formatMoney(amount, { symbol, burmeseDigits, signed: opts?.signed }),
    [symbol, burmeseDigits],
  )
}
