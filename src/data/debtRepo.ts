// Debt computations. Balances are derived from credit sales minus payments,
// computed at the customer level so a shopkeeper sees one number per customer.
import { daysOverdue } from '@/lib/date'
import type { Customer, Payment, Sale } from '@/lib/types'

// The unpaid portion captured at the moment of sale.
export function saleCredit(sale: Sale): number {
  return Math.max(0, sale.total - sale.paid)
}

// outstanding(customer) = Σ(sale.total - sale.paid) − Σ(payments)
export function computeBalances(sales: Sale[], payments: Payment[]): Map<string, number> {
  const balances = new Map<string, number>()
  for (const s of sales) {
    if (!s.customerId) continue
    const credit = saleCredit(s)
    if (credit <= 0) continue
    balances.set(s.customerId, (balances.get(s.customerId) ?? 0) + credit)
  }
  for (const p of payments) {
    balances.set(p.customerId, (balances.get(p.customerId) ?? 0) - p.amount)
  }
  // clamp tiny negatives to 0 (overpayment edge cases)
  for (const [k, v] of balances) balances.set(k, Math.max(0, Math.round(v)))
  return balances
}

export function customerBalance(customerId: string, sales: Sale[], payments: Payment[]): number {
  return computeBalances(sales, payments).get(customerId) ?? 0
}

export function totalOutstanding(sales: Sale[], payments: Payment[]): number {
  let sum = 0
  for (const v of computeBalances(sales, payments).values()) sum += v
  return sum
}

export interface CustomerDebt {
  customer: Customer
  balance: number
}

export function customersWithDebt(
  customers: Customer[],
  sales: Sale[],
  payments: Payment[],
): CustomerDebt[] {
  const balances = computeBalances(sales, payments)
  return customers
    .map((customer) => ({ customer, balance: balances.get(customer.id) ?? 0 }))
    .filter((c) => c.balance > 0)
    .sort((a, b) => b.balance - a.balance)
}

// Aging buckets by the age of each credit sale (days since it was made),
// or by due date when one is set. Used by the debt-aging report.
export interface AgingBuckets {
  current: number // 0–7 days
  week: number // 8–30 days
  month: number // 31–60 days
  old: number // 60+ days
  total: number
}

export function debtAging(sales: Sale[], payments: Payment[]): AgingBuckets {
  // Apply payments per-customer against their oldest credit first (FIFO) so the
  // aging reflects what actually remains unpaid.
  const buckets: AgingBuckets = { current: 0, week: 0, month: 0, old: 0, total: 0 }

  const byCustomer = new Map<string, Sale[]>()
  for (const s of sales) {
    if (!s.customerId || saleCredit(s) <= 0) continue
    const list = byCustomer.get(s.customerId) ?? []
    list.push(s)
    byCustomer.set(s.customerId, list)
  }
  const paidByCustomer = new Map<string, number>()
  for (const p of payments) {
    paidByCustomer.set(p.customerId, (paidByCustomer.get(p.customerId) ?? 0) + p.amount)
  }

  for (const [customerId, list] of byCustomer) {
    let remainingPayment = paidByCustomer.get(customerId) ?? 0
    const oldestFirst = [...list].sort((a, b) => a.createdAt - b.createdAt)
    for (const s of oldestFirst) {
      let owed = saleCredit(s)
      if (remainingPayment > 0) {
        const applied = Math.min(owed, remainingPayment)
        owed -= applied
        remainingPayment -= applied
      }
      if (owed <= 0) continue
      const age = daysOverdue(s.dueDate ?? s.createdAt)
      if (age <= 7) buckets.current += owed
      else if (age <= 30) buckets.week += owed
      else if (age <= 60) buckets.month += owed
      else buckets.old += owed
      buckets.total += owed
    }
  }
  return buckets
}

// Credit sales that are past their due date and still owed — for reminders.
export interface OverdueDebt {
  sale: Sale
  owed: number
  overdueDays: number
}

export function overdueDebts(sales: Sale[]): OverdueDebt[] {
  const out: OverdueDebt[] = []
  for (const s of sales) {
    const owed = saleCredit(s)
    if (owed <= 0 || !s.dueDate) continue
    const overdueDays = daysOverdue(s.dueDate)
    if (overdueDays > 0) out.push({ sale: s, owed, overdueDays })
  }
  return out.sort((a, b) => b.overdueDays - a.overdueDays)
}
