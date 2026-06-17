// Sales / invoices — the core transaction. Creating a sale atomically:
//  1. allocates the next invoice number,
//  2. writes the sale,
//  3. decrements stock + records stock movements for inventory items.
import { db } from '@/lib/db'
import { uid, roundMoney } from '@/lib/id'
import { formatInvoiceNo } from './businessRepo'
import type { PaymentMethod, Sale, SaleItem, SaleStatus } from '@/lib/types'

export interface CreateSaleItemInput {
  productId?: string
  name: string
  qty: number
  unitPrice: number
  costPrice: number
  discount: number
}

export interface CreateSaleInput {
  businessId: string
  customerId?: string
  customerName?: string
  items: CreateSaleItemInput[]
  discount: number // sale-level discount
  paid: number
  paymentMethod: PaymentMethod
  dueDate?: number
  note?: string
  createdBy: string
}

function computeStatus(paid: number, total: number): SaleStatus {
  if (paid >= total) return 'paid'
  if (paid > 0) return 'partial'
  return 'unpaid'
}

export async function createSale(input: CreateSaleInput): Promise<Sale> {
  const items: SaleItem[] = input.items.map((it) => ({
    productId: it.productId,
    name: it.name,
    qty: it.qty,
    unitPrice: it.unitPrice,
    costPrice: it.costPrice,
    discount: it.discount,
    lineTotal: roundMoney(it.qty * it.unitPrice - it.discount),
  }))
  const subtotal = roundMoney(items.reduce((s, it) => s + it.lineTotal, 0))
  const total = Math.max(0, roundMoney(subtotal - input.discount))
  const paid = roundMoney(Math.min(input.paid, total))

  return db.transaction('rw', db.business, db.sales, db.products, db.stockMovements, async () => {
    const business = await db.business.toCollection().first()
    if (!business) throw new Error('လုပ်ငန်း မတွေ့ပါ။')

    const invoiceNo = formatInvoiceNo(business.invoicePrefix, business.invoiceNextNumber)
    await db.business.update(business.id, {
      invoiceNextNumber: business.invoiceNextNumber + 1,
      updatedAt: Date.now(),
    })

    const sale: Sale = {
      id: uid('sal'),
      businessId: input.businessId,
      invoiceNo,
      customerId: input.customerId,
      customerName: input.customerName,
      items,
      subtotal,
      discount: input.discount,
      total,
      paid,
      paymentMethod: input.paymentMethod,
      status: computeStatus(paid, total),
      dueDate: input.dueDate,
      note: input.note?.trim() || undefined,
      createdAt: Date.now(),
      createdBy: input.createdBy,
    }
    await db.sales.add(sale)

    // Decrement stock for inventory-backed items.
    for (const it of items) {
      if (!it.productId) continue
      const product = await db.products.get(it.productId)
      if (!product) continue
      await db.products.update(product.id, {
        stockQty: product.stockQty - it.qty,
        updatedAt: Date.now(),
      })
      await db.stockMovements.add({
        id: uid('stk'),
        businessId: input.businessId,
        productId: product.id,
        productName: product.name,
        type: 'sale',
        qty: -it.qty,
        unitCost: it.costPrice,
        note: `အရောင်း ${invoiceNo}`,
        refType: 'sale',
        refId: sale.id,
        createdAt: Date.now(),
        createdBy: input.createdBy,
      })
    }

    return sale
  })
}

export async function getSale(id: string): Promise<Sale | undefined> {
  return db.sales.get(id)
}

export async function listSales(businessId: string): Promise<Sale[]> {
  const rows = await db.sales.where('businessId').equals(businessId).toArray()
  return rows.sort((a, b) => b.createdAt - a.createdAt)
}

export async function deleteSale(id: string): Promise<void> {
  // Restores stock for inventory items, then removes the sale + its movements.
  await db.transaction('rw', db.sales, db.products, db.stockMovements, db.payments, async () => {
    const sale = await db.sales.get(id)
    if (!sale) return
    for (const it of sale.items) {
      if (!it.productId) continue
      const product = await db.products.get(it.productId)
      if (product) {
        await db.products.update(product.id, { stockQty: product.stockQty + it.qty })
      }
    }
    await db.stockMovements.where('refId').equals(id).delete()
    await db.payments.where('saleId').equals(id).delete()
    await db.sales.delete(id)
  })
}

// Case-insensitive search across invoice no, customer name, and item names.
export function searchSales(sales: Sale[], query: string): Sale[] {
  const q = query.trim().toLowerCase()
  if (!q) return sales
  return sales.filter(
    (s) =>
      s.invoiceNo.toLowerCase().includes(q) ||
      (s.customerName?.toLowerCase().includes(q) ?? false) ||
      s.items.some((it) => it.name.toLowerCase().includes(q)),
  )
}
