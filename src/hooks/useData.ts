// Reactive data hooks (Dexie live queries) scoped to the active business.
// Components read through these so the UI updates instantly after any write.
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/lib/db'
import { useAuthStore } from '@/store/authStore'
import type {
  Business,
  Customer,
  Expense,
  Payment,
  Product,
  Sale,
  StockMovement,
} from '@/lib/types'

export function useBusiness(): Business | undefined {
  return useLiveQuery(() => db.business.toCollection().first(), [])
}

export function useSales(): Sale[] {
  const businessId = useAuthStore((s) => s.businessId)
  return (
    useLiveQuery(
      async () => {
        if (!businessId) return []
        const rows = await db.sales.where('businessId').equals(businessId).toArray()
        return rows.sort((a, b) => b.createdAt - a.createdAt)
      },
      [businessId],
    ) ?? []
  )
}

export function useProducts(): Product[] {
  const businessId = useAuthStore((s) => s.businessId)
  return (
    useLiveQuery(
      async () => {
        if (!businessId) return []
        const rows = await db.products.where('businessId').equals(businessId).toArray()
        return rows.sort((a, b) => a.name.localeCompare(b.name))
      },
      [businessId],
    ) ?? []
  )
}

export function useCustomers(): Customer[] {
  const businessId = useAuthStore((s) => s.businessId)
  return (
    useLiveQuery(
      async () => {
        if (!businessId) return []
        const rows = await db.customers.where('businessId').equals(businessId).toArray()
        return rows.sort((a, b) => a.name.localeCompare(b.name))
      },
      [businessId],
    ) ?? []
  )
}

export function useExpenses(): Expense[] {
  const businessId = useAuthStore((s) => s.businessId)
  return (
    useLiveQuery(
      async () => {
        if (!businessId) return []
        const rows = await db.expenses.where('businessId').equals(businessId).toArray()
        return rows.sort((a, b) => b.date - a.date)
      },
      [businessId],
    ) ?? []
  )
}

export function usePayments(): Payment[] {
  const businessId = useAuthStore((s) => s.businessId)
  return (
    useLiveQuery(
      async () => {
        if (!businessId) return []
        return db.payments.where('businessId').equals(businessId).toArray()
      },
      [businessId],
    ) ?? []
  )
}

export function useStockMovements(productId?: string): StockMovement[] {
  const businessId = useAuthStore((s) => s.businessId)
  return (
    useLiveQuery(
      async () => {
        if (!businessId) return []
        const rows = productId
          ? await db.stockMovements.where('productId').equals(productId).toArray()
          : await db.stockMovements.where('businessId').equals(businessId).toArray()
        return rows.sort((a, b) => b.createdAt - a.createdAt)
      },
      [businessId, productId],
    ) ?? []
  )
}

export function useUsers() {
  const businessId = useAuthStore((s) => s.businessId)
  return (
    useLiveQuery(
      async () => {
        if (!businessId) return []
        return db.users.where('businessId').equals(businessId).toArray()
      },
      [businessId],
    ) ?? []
  )
}
