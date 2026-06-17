import { describe, it, expect } from 'vitest'
import { grossProfit, saleCOGS, sumSalesTotal, topProducts } from './reportsRepo'
import type { Sale, SaleItem } from '@/lib/types'

function item(partial: Partial<SaleItem>): SaleItem {
  const qty = partial.qty ?? 1
  const unitPrice = partial.unitPrice ?? 0
  return {
    name: partial.name ?? 'item',
    productId: partial.productId,
    qty,
    unitPrice,
    costPrice: partial.costPrice ?? 0,
    discount: partial.discount ?? 0,
    lineTotal: partial.lineTotal ?? qty * unitPrice,
  }
}

function sale(items: SaleItem[], total?: number): Sale {
  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0)
  return {
    id: 's',
    businessId: 'b1',
    invoiceNo: 'INV',
    items,
    subtotal,
    discount: 0,
    total: total ?? subtotal,
    paid: total ?? subtotal,
    paymentMethod: 'cash',
    status: 'paid',
    createdAt: Date.now(),
    createdBy: 'u1',
  }
}

describe('reports', () => {
  it('computes COGS and gross profit', () => {
    const s = sale([
      item({ name: 'A', qty: 2, unitPrice: 1000, costPrice: 600, lineTotal: 2000 }),
      item({ name: 'B', qty: 1, unitPrice: 500, costPrice: 300, lineTotal: 500 }),
    ])
    expect(saleCOGS(s)).toBe(1500) // 2*600 + 300
    expect(grossProfit([s])).toBe(1000) // 2500 - 1500
  })

  it('sums sale totals', () => {
    const a = sale([item({ qty: 1, unitPrice: 1000, lineTotal: 1000 })])
    const b = sale([item({ qty: 1, unitPrice: 500, lineTotal: 500 })])
    expect(sumSalesTotal([a, b])).toBe(1500)
  })

  it('ranks top products by revenue', () => {
    const s = sale([
      item({ productId: 'p1', name: 'Rice', qty: 3, unitPrice: 2000, costPrice: 1800, lineTotal: 6000 }),
      item({ productId: 'p2', name: 'Oil', qty: 1, unitPrice: 7500, costPrice: 6500, lineTotal: 7500 }),
    ])
    const tops = topProducts([s], 5)
    expect(tops[0].name).toBe('Oil')
    expect(tops[0].revenue).toBe(7500)
    expect(tops[1].name).toBe('Rice')
  })
})
