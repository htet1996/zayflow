// Auth/session state. Only the user id is persisted; the full user record is
// re-read from IndexedDB on boot so credentials aren't duplicated in storage.
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { authenticate } from '@/data/usersRepo'
import { getBusiness } from '@/data/businessRepo'
import { useUIStore } from './uiStore'
import { db } from '@/lib/db'
import type { User } from '@/lib/types'

interface AuthState {
  userId: string | null
  user: User | null
  businessId: string | null
  status: 'loading' | 'ready'
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  refresh: () => Promise<void>
}

// Pull language + currency from the business into the synchronous UI store.
async function syncBusinessPrefs() {
  const b = await getBusiness()
  if (b) {
    useUIStore.getState().setLang(b.language)
    useUIStore.getState().setCurrencySymbol(b.currencySymbol)
  }
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      userId: null,
      user: null,
      businessId: null,
      status: 'loading',

      login: async (email, password) => {
        const user = await authenticate(email, password)
        set({ userId: user.id, user, businessId: user.businessId, status: 'ready' })
        await syncBusinessPrefs()
      },

      logout: () => set({ userId: null, user: null, businessId: null, status: 'ready' }),

      refresh: async () => {
        const { userId } = get()
        if (!userId) {
          set({ status: 'ready', user: null, businessId: null })
          return
        }
        const user = await db.users.get(userId)
        if (user && user.active) {
          set({ user, businessId: user.businessId, status: 'ready' })
          await syncBusinessPrefs()
        } else {
          set({ userId: null, user: null, businessId: null, status: 'ready' })
        }
      },
    }),
    {
      name: 'zayflow-auth',
      partialize: (s) => ({ userId: s.userId }),
    },
  ),
)
