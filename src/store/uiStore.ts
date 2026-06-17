// UI-level preferences that need to be available synchronously (before the DB
// loads) — language, currency symbol, digit style. Synced from the Business
// record after load and persisted to localStorage for instant first paint.
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Language } from '@/lib/types'

interface UIState {
  lang: Language
  currencySymbol: string
  burmeseDigits: boolean
  notificationsEnabled: boolean
  setLang: (lang: Language) => void
  setCurrencySymbol: (s: string) => void
  setBurmeseDigits: (b: boolean) => void
  setNotificationsEnabled: (v: boolean) => void
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      lang: 'en',
      currencySymbol: 'Ks',
      burmeseDigits: false,
      notificationsEnabled: false,
      setLang: (lang) => set({ lang }),
      setCurrencySymbol: (currencySymbol) => set({ currencySymbol }),
      setBurmeseDigits: (burmeseDigits) => set({ burmeseDigits }),
      setNotificationsEnabled: (notificationsEnabled) => set({ notificationsEnabled }),
    }),
    { name: 'zayflow-ui' },
  ),
)
