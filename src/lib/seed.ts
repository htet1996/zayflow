// Demo / seed data: a realistic Myanmar mini-mart so the app is useful the
// moment it opens (dashboard, reports, and debt book all have content).
import { db, resetDatabase } from '@/lib/db'
import { uid } from '@/lib/id'
import { hashPassword } from '@/lib/auth'
import type {
  Business,
  Customer,
  Expense,
  Payment,
  Product,
  Sale,
  SaleItem,
  StockMovement,
  User,
} from '@/lib/types'

const DAY = 24 * 60 * 60 * 1000

// Tiny deterministic PRNG so demo data is stable across reloads.
function makeRng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 0xffffffff
  }
}
const rng = makeRng(20260612)
const pick = <T>(arr: T[]): T => arr[Math.floor(rng() * arr.length)]
const between = (a: number, b: number) => a + Math.floor(rng() * (b - a + 1))

export const DEMO_OWNER = { email: 'owner@zayflow.app', password: 'demo1234' }
export const DEMO_STAFF = { email: 'staff@zayflow.app', password: 'demo1234' }

export async function isSeeded(): Promise<boolean> {
  return (await db.business.count()) > 0
}

export async function seedDemoData(): Promise<void> {
  await resetDatabase()
  const now = Date.now()
  const businessId = uid('biz')

  const business: Business = {
    id: businessId,
    name: 'ရွှေဇဝါ စတိုးဆိုင်',
    phone: '09-450 123 456',
    address: 'အမှတ် ၂၅၊ ဗိုလ်ချုပ်လမ်း၊ မြို့မရပ်ကွက်',
    currency: 'MMK',
    currencySymbol: 'Ks',
    language: 'en',
    invoicePrefix: 'INV-',
    invoiceNextNumber: 1,
    createdAt: now,
    updatedAt: now,
  }

  const ownerPw = await hashPassword(DEMO_OWNER.password)
  const staffPw = await hashPassword(DEMO_STAFF.password)
  const owner: User = {
    id: uid('usr'),
    businessId,
    name: 'ဦးကျော်ဇော',
    email: DEMO_OWNER.email,
    phone: '09-450 123 456',
    passwordHash: ownerPw.hash,
    passwordSalt: ownerPw.salt,
    role: 'owner',
    active: true,
    createdAt: now,
  }
  const staff: User = {
    id: uid('usr'),
    businessId,
    name: 'မသူဇာ',
    email: DEMO_STAFF.email,
    passwordHash: staffPw.hash,
    passwordSalt: staffPw.salt,
    role: 'staff',
    active: true,
    createdAt: now,
  }

  const customers: Customer[] = [
    ['ဒေါ်မြမြ', '09-251 110 220', 'ရွှေပြည်သာလမ်း'],
    ['ကိုအောင်ကို', '09-771 330 440', 'အောင်ချမ်းသာရပ်'],
    ['မမြတ်နိုး', '09-420 550 660', 'ဈေးတန်းလမ်း'],
    ['ဦးဘသန်း', '09-963 770 880', 'ကံ့ကော်လမ်း'],
    ['ကိုဇော်လင်း', '09-795 990 100', 'မြို့သစ်ရပ်ကွက်'],
  ].map(([name, phone, address]) => ({
    id: uid('cus'),
    businessId,
    name,
    phone,
    address,
    createdAt: now - between(20, 60) * DAY,
    updatedAt: now,
  }))

  // [name, unit, cost, sell, startStock, lowThreshold, category]
  const productSeeds: [string, string, number, number, number, number, string][] = [
    ['ဆန် (ပေါ်ဆန်း)', 'ပြည်', 1800, 2200, 60, 10, 'ကုန်ခြောက်'],
    ['စားအုန်းဆီ', 'ပိဿာ', 6500, 7500, 28, 5, 'ကုန်ခြောက်'],
    ['ကြက်သွန်နီ', 'ပိဿာ', 2500, 3200, 35, 8, 'ဟင်းသီးဟင်းရွက်'],
    ['ဆားထုပ်', 'ထုပ်', 300, 500, 90, 20, 'ကုန်ခြောက်'],
    ['ခေါက်ဆွဲခြောက်', 'ထုပ်', 250, 400, 70, 15, 'ကုန်ခြောက်'],
    ['ကော်ဖီမစ် (၃-in-၁)', 'ထုပ်', 200, 300, 180, 40, 'အချိုရည်'],
    ['အချိုရည် (ဘူး)', 'ဘူး', 600, 900, 48, 12, 'အချိုရည်'],
    ['မုန့်ဖက်ထုပ်', 'ထုပ်', 150, 250, 80, 20, 'မုန့်'],
    ['ဆပ်ပြာ', 'ခု', 700, 1000, 25, 6, 'အိမ်သုံး'],
    ['ဖုန်းဘေ(၁၀၀၀)', 'ခု', 960, 1000, 6, 10, 'ဖုန်း'],
  ]

  const products: Product[] = productSeeds.map(([name, unit, cost, sell, stock, low, category]) => ({
    id: uid('prd'),
    businessId,
    name,
    category,
    unit,
    costPrice: cost,
    sellPrice: sell,
    stockQty: stock,
    lowStockThreshold: low,
    active: true,
    createdAt: now - 45 * DAY,
    updatedAt: now,
  }))

  const stockMovements: StockMovement[] = products.map((p) => ({
    id: uid('stk'),
    businessId,
    productId: p.id,
    productName: p.name,
    type: 'in',
    qty: p.stockQty,
    unitCost: p.costPrice,
    note: 'အစဦးလက်ကျန်',
    refType: 'manual',
    createdAt: now - 45 * DAY,
    createdBy: owner.id,
  }))

  // Generate sales spread across the last 14 days.
  const sales: Sale[] = []
  const payments: Payment[] = []
  let invoiceSeq = 1
  const stockByProduct = new Map(products.map((p) => [p.id, p.stockQty]))

  for (let d = 13; d >= 0; d--) {
    const dayTs = now - d * DAY
    const salesToday = between(1, 4)
    for (let k = 0; k < salesToday; k++) {
      const at = dayTs + between(8, 19) * 60 * 60 * 1000 + between(0, 59) * 60 * 1000
      const lineCount = between(1, 3)
      const chosen = new Set<string>()
      const items: SaleItem[] = []
      for (let i = 0; i < lineCount; i++) {
        const p = pick(products)
        if (chosen.has(p.id)) continue
        chosen.add(p.id)
        const qty = between(1, 5)
        const lineTotal = qty * p.sellPrice
        items.push({
          productId: p.id,
          name: p.name,
          qty,
          unitPrice: p.sellPrice,
          costPrice: p.costPrice,
          discount: 0,
          lineTotal,
        })
        stockByProduct.set(p.id, (stockByProduct.get(p.id) ?? 0) - qty)
        stockMovements.push({
          id: uid('stk'),
          businessId,
          productId: p.id,
          productName: p.name,
          type: 'sale',
          qty: -qty,
          unitCost: p.costPrice,
          note: `အရောင်း INV-${String(invoiceSeq).padStart(6, '0')}`,
          refType: 'sale',
          createdAt: at,
          createdBy: pick([owner.id, staff.id]),
        })
      }
      if (items.length === 0) continue
      const subtotal = items.reduce((s, it) => s + it.lineTotal, 0)
      const discount = rng() < 0.2 ? between(1, 5) * 100 : 0
      const total = subtotal - discount

      // ~30% of sales are on credit to a known customer.
      const onCredit = rng() < 0.3
      const customer = onCredit ? pick(customers) : undefined
      const paid = onCredit ? (rng() < 0.5 ? 0 : Math.floor(total / 2 / 100) * 100) : total
      const saleId = uid('sal')
      sales.push({
        id: saleId,
        businessId,
        invoiceNo: `INV-${String(invoiceSeq).padStart(6, '0')}`,
        customerId: customer?.id,
        customerName: customer?.name,
        items,
        subtotal,
        discount,
        total,
        paid,
        paymentMethod: onCredit ? 'credit' : pick(['cash', 'cash', 'cash', 'qr']),
        status: paid >= total ? 'paid' : paid > 0 ? 'partial' : 'unpaid',
        dueDate: onCredit ? at + between(7, 30) * DAY : undefined,
        createdAt: at,
        createdBy: pick([owner.id, staff.id]),
      })
      invoiceSeq++
    }
  }

  // A couple of debt settlements so the ledger shows payments too.
  const creditSales = sales.filter((s) => s.customerId && s.total - s.paid > 0)
  for (let i = 0; i < Math.min(3, creditSales.length); i++) {
    const s = creditSales[i]
    payments.push({
      id: uid('pay'),
      businessId,
      customerId: s.customerId!,
      saleId: s.id,
      amount: Math.floor((s.total - s.paid) / 2 / 100) * 100,
      method: 'cash',
      note: 'တစ်ဆိုင်းချ ပေးချေမှု',
      createdAt: s.createdAt + 2 * DAY,
      createdBy: owner.id,
    })
  }

  // Update final stock levels.
  for (const p of products) p.stockQty = Math.max(0, stockByProduct.get(p.id) ?? p.stockQty)

  // Expenses across the period.
  const expenseSeeds: [string, number, number][] = [
    ['ကုန်ပစ္စည်းဝယ်ယူ', 250000, 12],
    ['ဆိုင်ခန်းခ', 150000, 10],
    ['လစာ', 200000, 8],
    ['မီတာခ', 35000, 6],
    ['သယ်ယူပို့ဆောင်', 18000, 5],
    ['ဖုန်း/အင်တာနက်', 20000, 3],
    ['ကုန်ပစ္စည်းဝယ်ယူ', 180000, 2],
    ['ထုပ်ပိုးခ', 12000, 1],
  ]
  const expenses: Expense[] = expenseSeeds.map(([category, amount, daysAgo]) => ({
    id: uid('exp'),
    businessId,
    category,
    amount,
    method: 'cash',
    date: now - daysAgo * DAY,
    createdAt: now - daysAgo * DAY,
    createdBy: owner.id,
  }))

  await db.transaction(
    'rw',
    [db.business, db.users, db.customers, db.products, db.sales, db.payments, db.expenses, db.stockMovements],
    async () => {
      await db.business.add(business)
      await db.users.bulkAdd([owner, staff])
      await db.customers.bulkAdd(customers)
      await db.products.bulkAdd(products)
      await db.sales.bulkAdd(sales)
      await db.payments.bulkAdd(payments)
      await db.expenses.bulkAdd(expenses)
      await db.stockMovements.bulkAdd(stockMovements)
    },
  )
}

// Create a fresh, empty business + owner (used by the sign-up flow).
export async function createFreshBusiness(input: {
  businessName: string
  ownerName: string
  email: string
  password: string
}): Promise<void> {
  const now = Date.now()
  const businessId = uid('biz')
  const pw = await hashPassword(input.password)
  const business: Business = {
    id: businessId,
    name: input.businessName.trim(),
    currency: 'MMK',
    currencySymbol: 'Ks',
    language: 'en',
    invoicePrefix: 'INV-',
    invoiceNextNumber: 1,
    createdAt: now,
    updatedAt: now,
  }
  const owner: User = {
    id: uid('usr'),
    businessId,
    name: input.ownerName.trim(),
    email: input.email.trim().toLowerCase(),
    passwordHash: pw.hash,
    passwordSalt: pw.salt,
    role: 'owner',
    active: true,
    createdAt: now,
  }
  await db.transaction('rw', db.business, db.users, async () => {
    await db.business.add(business)
    await db.users.add(owner)
  })
}
