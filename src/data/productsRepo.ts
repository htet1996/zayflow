// Product / inventory CRUD + stock adjustments (with movement history).
import { db } from '@/lib/db'
import { uid } from '@/lib/id'
import type { Product, StockMovement, StockMovementType } from '@/lib/types'

export async function listProducts(businessId: string): Promise<Product[]> {
  const rows = await db.products.where('businessId').equals(businessId).toArray()
  return rows.sort((a, b) => a.name.localeCompare(b.name))
}

export async function getProduct(id: string): Promise<Product | undefined> {
  return db.products.get(id)
}

export interface ProductInput {
  name: string
  sku?: string
  category?: string
  unit: string
  costPrice: number
  sellPrice: number
  stockQty: number
  lowStockThreshold: number
}

export async function createProduct(businessId: string, input: ProductInput): Promise<Product> {
  const now = Date.now()
  const product: Product = {
    id: uid('prd'),
    businessId,
    name: input.name.trim(),
    sku: input.sku?.trim() || undefined,
    category: input.category?.trim() || undefined,
    unit: input.unit.trim() || 'ခု',
    costPrice: input.costPrice,
    sellPrice: input.sellPrice,
    stockQty: input.stockQty,
    lowStockThreshold: input.lowStockThreshold,
    active: true,
    createdAt: now,
    updatedAt: now,
  }
  await db.products.add(product)
  if (input.stockQty > 0) {
    await db.stockMovements.add(buildMovement(businessId, product, 'in', input.stockQty, input.costPrice, 'အစဦးလက်ကျန်', 'system'))
  }
  return product
}

export async function updateProduct(id: string, input: ProductInput): Promise<void> {
  await db.products.update(id, {
    name: input.name.trim(),
    sku: input.sku?.trim() || undefined,
    category: input.category?.trim() || undefined,
    unit: input.unit.trim() || 'ခု',
    costPrice: input.costPrice,
    sellPrice: input.sellPrice,
    lowStockThreshold: input.lowStockThreshold,
    updatedAt: Date.now(),
  })
}

export async function deleteProduct(id: string): Promise<void> {
  await db.products.delete(id)
}

function buildMovement(
  businessId: string,
  product: Product,
  type: StockMovementType,
  qty: number,
  unitCost: number | undefined,
  note: string,
  createdBy: string,
): StockMovement {
  return {
    id: uid('stk'),
    businessId,
    productId: product.id,
    productName: product.name,
    type,
    qty,
    unitCost,
    note,
    refType: 'manual',
    createdAt: Date.now(),
    createdBy,
  }
}

// Adjust stock by a signed delta and record a movement. `type` describes intent.
export async function adjustStock(
  productId: string,
  delta: number,
  type: StockMovementType,
  note: string,
  createdBy: string,
): Promise<void> {
  await db.transaction('rw', db.products, db.stockMovements, async () => {
    const product = await db.products.get(productId)
    if (!product) throw new Error('ကုန်ပစ္စည်း မတွေ့ပါ။')
    const newQty = product.stockQty + delta
    await db.products.update(productId, { stockQty: newQty, updatedAt: Date.now() })
    await db.stockMovements.add(
      buildMovement(product.businessId, product, type, delta, product.costPrice, note, createdBy),
    )
  })
}

export async function listMovements(businessId: string, productId?: string): Promise<StockMovement[]> {
  let rows: StockMovement[]
  if (productId) {
    rows = await db.stockMovements.where('productId').equals(productId).toArray()
  } else {
    rows = await db.stockMovements.where('businessId').equals(businessId).toArray()
  }
  return rows.sort((a, b) => b.createdAt - a.createdAt)
}

export function isLowStock(p: Product): boolean {
  return p.stockQty <= p.lowStockThreshold
}
