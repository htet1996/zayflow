import { describe, it, expect } from 'vitest'
import { computeBalances, totalOutstanding, saleCredit, debtAging } from './debtRepo'
import type { Sale, Payment } from '@/lib/types'

const DAY = 24 * 60 * 60 * 1000
const now = Date.now()

function sale(partial: Partial<Sale>): Sale {
  return {
    id: partial.id ?? 's1',
    businessId: 'b1',
    invoiceNo: 'INV-1',
    customerId: partial.customerId,
    customerName: 'X',
    items: [],
    subtotal: partial.total ?? 0,
    discount: 0,
    total: partial.total ?? 0,
    paid: partial.paid ?? 0,
    paymentMethod: 'credit',
    status: 'unpaid',
    createdAt: partial.createdAt ?? now,
    createdBy: 'u1',
    ...partial,
  }
}

function payment(partial: Partial<Payment>): Payment {
  return {
    id: partial.id ?? 'p1',
    businessId: 'b1',
    customerId: partial.customerId ?? 'c1',
    amount: partial.amount ?? 0,
    method: 'cash',
    createdAt: partial.createdAt ?? now,
    createdBy: 'u1',
    ...partial,
  }
}

describe('debt calculations', () => {
  it('computes credit owed on a sale', () => {
    expect(saleCredit(sale({ total: 1000, paid: 400 }))).toBe(600)
    expect(saleCredit(sale({ total: 1000, paid: 1000 }))).toBe(0)
  })

  it('aggregates a customer balance from sales minus payments', () => {
    const sales = [
      sale({ id: 's1', customerId: 'c1', total: 1000, paid: 0 }),
      sale({ id: 's2', customerId: 'c1', total: 500, paid: 500 }),
    ]
    const payments = [payment({ customerId: 'c1', amount: 300 })]
    const balances = computeBalances(sales, payments)
    expect(balances.get('c1')).toBe(700) // 1000 owed - 300 paid
    expect(totalOutstanding(sales, payments)).toBe(700)
  })

  it('never returns a negative balance on overpayment', () => {
    const sales = [sale({ customerId: 'c1', total: 100, paid: 0 })]
    const payments = [payment({ customerId: 'c1', amount: 250 })]
    expect(computeBalances(sales, payments).get('c1')).toBe(0)
  })

  it('buckets debt by age', () => {
    const sales = [
      sale({ id: 'a', customerId: 'c1', total: 100, paid: 0, createdAt: now - 2 * DAY }),
      sale({ id: 'b', customerId: 'c2', total: 200, paid: 0, createdAt: now - 20 * DAY }),
      sale({ id: 'c', customerId: 'c3', total: 300, paid: 0, createdAt: now - 90 * DAY }),
    ]
    const aging = debtAging(sales, [])
    expect(aging.current).toBe(100)
    expect(aging.week).toBe(200)
    expect(aging.old).toBe(300)
    expect(aging.total).toBe(600)
  })
})
