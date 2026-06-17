// Reporting + dashboard aggregations. Pure functions over already-loaded rows
// so screens can compute reactively from live queries (and are easy to test).
import { inRange, type Range, rangeToday } from '@/lib/date'
import type { Expense, Payment, Sale } from '@/lib/types'

export function salesInRange(sales: Sale[], r: Range): Sale[] {
  return sales.filter((s) => inRange(s.createdAt, r))
}
export function expensesInRange(expenses: Expense[], r: Range): Expense[] {
  return expenses.filter((e) => inRange(e.date, r))
}
export function paymentsInRange(payments: Payment[], r: Range): Payment[] {
  return payments.filter((p) => inRange(p.createdAt, r))
}

export function sumSalesTotal(sales: Sale[]): number {
  return sales.reduce((s, x) => s + x.total, 0)
}
export function sumExpenses(expenses: Expense[]): number {
  return expenses.reduce((s, x) => s + x.amount, 0)
}

// Cost of goods sold for a single sale (captured costs at sale time).
export function saleCOGS(sale: Sale): number {
  return sale.items.reduce((s, it) => s + it.qty * it.costPrice, 0)
}

// Gross profit estimate: revenue (after discounts) minus COGS.
export function grossProfit(sales: Sale[]): number {
  return sales.reduce((s, sale) => s + (sale.total - saleCOGS(sale)), 0)
}

export interface CashSummary {
  cashIn: number // cash received from sales + debt settlements
  cashOut: number // cash expenses
  net: number
}

// Net cash movement within a range (cash-method only).
export function cashSummary(
  sales: Sale[],
  payments: Payment[],
  expenses: Expense[],
  r: Range,
): CashSummary {
  const cashIn =
    salesInRange(sales, r)
      .filter((s) => s.paymentMethod === 'cash')
      .reduce((s, x) => s + x.paid, 0) +
    paymentsInRange(payments, r)
      .filter((p) => p.method === 'cash')
      .reduce((s, x) => s + x.amount, 0)
  const cashOut = expensesInRange(expenses, r)
    .filter((e) => e.method === 'cash')
    .reduce((s, x) => s + x.amount, 0)
  return { cashIn, cashOut, net: cashIn - cashOut }
}

export interface ProductSalesRow {
  productId?: string
  name: string
  qty: number
  revenue: number
  profit: number
}

// Best-selling products by revenue within a set of sales.
export function topProducts(sales: Sale[], limit = 5): ProductSalesRow[] {
  const map = new Map<string, ProductSalesRow>()
  for (const sale of sales) {
    for (const it of sale.items) {
      const key = it.productId ?? `name:${it.name}`
      const row = map.get(key) ?? { productId: it.productId, name: it.name, qty: 0, revenue: 0, profit: 0 }
      row.qty += it.qty
      row.revenue += it.lineTotal
      row.profit += it.lineTotal - it.qty * it.costPrice
      map.set(key, row)
    }
  }
  return Array.from(map.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, limit)
}

export interface DaySeriesPoint {
  label: string
  ts: number
  sales: number
  expenses: number
}

// Daily series for the last N days (oldest → newest) for the report chart.
export function dailySeries(
  sales: Sale[],
  expenses: Expense[],
  days: number,
): DaySeriesPoint[] {
  const out: DaySeriesPoint[] = []
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  for (let i = days - 1; i >= 0; i--) {
    const start = new Date(now)
    start.setDate(now.getDate() - i)
    const dayStart = start.getTime()
    const dayEnd = dayStart + 24 * 60 * 60 * 1000 - 1
    const r: Range = { start: dayStart, end: dayEnd }
    out.push({
      label: `${start.getDate()}/${start.getMonth() + 1}`,
      ts: dayStart,
      sales: sumSalesTotal(salesInRange(sales, r)),
      expenses: sumExpenses(expensesInRange(expenses, r)),
    })
  }
  return out
}

export interface ExpenseByCategory {
  category: string
  amount: number
}
export function expensesByCategory(expenses: Expense[]): ExpenseByCategory[] {
  const map = new Map<string, number>()
  for (const e of expenses) map.set(e.category, (map.get(e.category) ?? 0) + e.amount)
  return Array.from(map.entries())
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount)
}

// Today's headline numbers for the dashboard.
export interface TodayMetrics {
  salesTotal: number
  salesCount: number
  expensesTotal: number
  cashNet: number
  profit: number
}
export function todayMetrics(sales: Sale[], payments: Payment[], expenses: Expense[]): TodayMetrics {
  const r = rangeToday()
  const todays = salesInRange(sales, r)
  return {
    salesTotal: sumSalesTotal(todays),
    salesCount: todays.length,
    expensesTotal: sumExpenses(expensesInRange(expenses, r)),
    cashNet: cashSummary(sales, payments, expenses, r).net,
    profit: grossProfit(todays),
  }
}
